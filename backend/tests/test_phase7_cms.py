from app.core.security import create_access_token, hash_password
from app.models import CmsArticle, User


def add_user(Session, *, email, role="admin"):
    with Session() as db:
        user = User(
            email=email,
            full_name=f"{role.title()} Test User",
            password_hash=hash_password("ValidPass123"),
            role=role,
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return user


def add_article(Session, admin, **overrides):
    with Session() as db:
        article = CmsArticle(
            slug=overrides.get("slug", "test-article"),
            title=overrides.get("title", "Test Article"),
            category=overrides.get("category", "Account and Login"),
            summary=overrides.get("summary", "Test article summary"),
            meta_description="Test metadata",
            body_markdown=overrides.get("body", "Test article body"),
            is_published=overrides.get("is_published", True),
            published_at=__import__("datetime").datetime.now(
                __import__("datetime").timezone.utc
            ) if overrides.get("is_published", True) else None,
            author_id=admin.id,
        )
        db.add(article)
        db.commit()
        db.refresh(article)
        return article


def bearer(user):
    return {"Authorization": f"Bearer {create_access_token(user.id, user.role)}"}


def test_public_kb_excludes_drafts(auth_client):
    client, Session = auth_client
    admin = add_user(Session, email="phase7-admin@example.test")
    add_article(Session, admin, slug="published-help", title="Published Help")
    add_article(
        Session,
        admin,
        slug="draft-help",
        title="Draft Help",
        is_published=False,
    )

    listing = client.get("/api/v1/kb/articles")
    assert listing.status_code == 200
    assert listing.json()["pagination"]["total"] == 1
    assert listing.json()["items"][0]["slug"] == "published-help"

    draft = client.get("/api/v1/kb/articles/draft-help")
    assert draft.status_code == 404


def test_public_kb_search_and_category_filter(auth_client):
    client, Session = auth_client
    admin = add_user(Session, email="phase7-admin2@example.test")
    add_article(
        Session,
        admin,
        slug="reset-password",
        title="Reset your password",
        category="Account and Login",
        body="Use the reset link",
    )

    search = client.get("/api/v1/kb/articles", params={"q": "reset"})
    assert search.status_code == 200
    assert search.json()["pagination"]["total"] == 1

    category = client.get(
        "/api/v1/kb/articles",
        params={"category": "Account and Login"},
    )
    assert category.status_code == 200
    assert category.json()["pagination"]["total"] == 1


def test_customer_cannot_mutate_cms(auth_client):
    client, Session = auth_client
    customer = add_user(Session, email="phase7-customer@example.test", role="customer")
    response = client.post(
        "/api/v1/admin/cms/articles",
        headers=bearer(customer),
        json={
            "title": "Forbidden Article",
            "slug": "forbidden-article",
            "category": "General",
            "body_markdown": "Forbidden",
            "is_published": True,
        },
    )
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "INSUFFICIENT_PERMISSIONS"


def test_admin_create_publish_unpublish_and_delete(auth_client):
    client, Session = auth_client
    admin = add_user(Session, email="phase7-admin3@example.test")

    created = client.post(
        "/api/v1/admin/cms/articles",
        headers=bearer(admin),
        json={
            "title": "Lifecycle Article",
            "slug": "lifecycle-article",
            "category": "Account and Login",
            "summary": "Lifecycle summary",
            "body_markdown": "Lifecycle body",
            "is_published": False,
        },
    )
    assert created.status_code == 201
    article_id = created.json()["id"]
    assert created.json()["published_at"] is None

    published = client.put(
        f"/api/v1/admin/cms/articles/{article_id}",
        headers=bearer(admin),
        json={
            "title": "Lifecycle Article",
            "slug": "lifecycle-article",
            "category": "Account and Login",
            "summary": "Lifecycle summary",
            "body_markdown": "Lifecycle body",
            "is_published": True,
        },
    )
    assert published.status_code == 200
    assert published.json()["published_at"] is not None

    public = client.get("/api/v1/kb/articles/lifecycle-article")
    assert public.status_code == 200

    unpublished = client.put(
        f"/api/v1/admin/cms/articles/{article_id}",
        headers=bearer(admin),
        json={
            "title": "Lifecycle Article",
            "slug": "lifecycle-article",
            "category": "Account and Login",
            "summary": "Lifecycle summary",
            "body_markdown": "Lifecycle body",
            "is_published": False,
        },
    )
    assert unpublished.status_code == 200
    assert unpublished.json()["published_at"] is None

    deleted = client.delete(
        f"/api/v1/admin/cms/articles/{article_id}",
        headers=bearer(admin),
    )
    assert deleted.status_code == 204


def test_duplicate_slug_and_invalid_slug(auth_client):
    client, Session = auth_client
    admin = add_user(Session, email="phase7-admin4@example.test")
    add_article(Session, admin, slug="duplicate-slug")

    duplicate = client.post(
        "/api/v1/admin/cms/articles",
        headers=bearer(admin),
        json={
            "title": "Duplicate",
            "slug": "duplicate-slug",
            "category": "General",
            "body_markdown": "Duplicate body",
            "is_published": False,
        },
    )
    assert duplicate.status_code == 409

    invalid = client.post(
        "/api/v1/admin/cms/articles",
        headers=bearer(admin),
        json={
            "title": "Invalid",
            "slug": "Invalid Slug",
            "category": "General",
            "body_markdown": "Invalid body",
            "is_published": False,
        },
    )
    assert invalid.status_code == 422
