export type Sentiment = "POSITIVE" | "NEUTRAL" | "NEGATIVE";
export type Status = "OPEN" | "PENDING" | "RESOLVED" | "CLOSED";
export type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export type Direction = "INBOUND" | "OUTBOUND";
export type MessageType = "TEXT" | "IMAGE" | "AUDIO";
export type Queue = "new" | "active" | "history";

export interface Contact {
  id: string;
  name: string;
  phone: string;
  company: string | null;
  email: string | null;
  tags: string[];
  avatarColor: string;
}

export interface AgentRef {
  id: string;
  name: string;
  avatarColor: string;
}

export type Role = "ADMIN" | "AGENT";

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatarColor: string;
  active: boolean;
  createdAt: string;
  _count?: { conversations: number };
}

export interface ConversationListItem {
  id: string;
  subject: string | null;
  status: Status;
  priority: Priority;
  sentiment: Sentiment;
  sentimentScore: number;
  lastMessageAt: string;
  closedAt: string | null;
  contact: Contact;
  assignee: AgentRef | null;
  lastMessage: { body: string; direction: Direction; type: MessageType } | null;
  unread: number;
}

export interface Message {
  id: string;
  body: string;
  direction: Direction;
  type: MessageType;
  mediaUrl: string | null;
  createdAt: string;
  sentiment: Sentiment;
  sentimentScore: number;
  author: AgentRef | null;
}

export interface ConversationDetail {
  id: string;
  subject: string | null;
  status: Status;
  priority: Priority;
  sentiment: Sentiment;
  sentimentScore: number;
  channel: string;
  resolutionNote: string | null;
  closedAt: string | null;
  contact: Contact;
  assignee: AgentRef | null;
  messages: Message[];
}

export interface Metrics {
  totals: { total: number; open: number; pending: number; resolved: number };
  sentiment: { positive: number; neutral: number; negative: number };
  volumeByDay: { label: string; total: number; negativos: number }[];
  agents: { id: string; name: string; avatarColor: string; count: number }[];
}
