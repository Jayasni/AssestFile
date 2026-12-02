export type Role = "customer" | "agent" | "admin";

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: Role;
  is_active: boolean;
}

export interface Ticket {
  id: number;
  ticket_code: string;
  customer_id: number;
  assigned_agent_id: number | null;
  category_id: number;
  subject: string;
  description: string;
  priority: "low" | "medium" | "high" | "urgent";
  status: "open" | "in_progress" | "pending" | "resolved" | "closed";
  created_at: string;
  updated_at: string;
  assigned_agent_name?: string | null;
  category_name?: string | null;
}

export interface TicketMessage {
  id: number;
  author_id: number;
  body: string;
  is_internal_note: boolean;
  created_at: string;
}

export interface TicketHistory {
  id: number;
  old_status: string | null;
  new_status: string;
  note: string | null;
  changed_by_id: number;
  changed_by_name?: string | null;
  created_at: string;
}

export interface CmsArticle {
  id: number;
  slug: string;
  title: string;
  category: string;
  summary: string | null;
  meta_description: string | null;
  body_markdown: string;
  is_published: boolean;
  published_at: string | null;
  author_id: number | null;
  created_at: string;
  updated_at: string;
}

export interface Notification {
  id: number;
  ticket_id: number | null;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface Attachment {
  id: number;
  original_filename: string;
  mime_type: string;
  file_size_bytes: number;
  created_at: string;
}

export interface TicketDetail extends Ticket {
  messages: TicketMessage[];
  history: TicketHistory[];
  attachments?: Attachment[];
}
