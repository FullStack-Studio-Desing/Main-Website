export type Role = "admin" | "client";
export type ClientStatus = "active" | "paused" | "archived";
export type PlanId = "starter" | "growth" | "scale" | "custom";
export type PaymentStatus = "paid" | "pending" | "failed" | "refunded" | "partially_refunded";
export type ReportStatus = "draft" | "published";
export type ProjectStatus =
  | "planning"
  | "active"
  | "paused"
  | "completed"
  | "cancelled";
export type InvoiceStatus =
  | "draft"
  | "sent"
  | "paid"
  | "failed"
  | "void"
  | "refunded"
  | "partially_refunded";
export type InvoiceBillingType = "one_time" | "recurring";
export type PaymentMethodStatus = "active" | "removed";
export type TaxIdType = "RFC" | "CURP";
export type ClientContactKind = "email" | "phone";
export type TaskStatus = "todo" | "in_progress" | "blocked" | "done";
export type TaskPriority = "low" | "normal" | "high" | "urgent";
export type ProjectUpdateKind = "note" | "milestone" | "blocker" | "delivery";

export type TicketStatus =
  | "open"
  | "awaiting_studio"
  | "awaiting_client"
  | "in_progress"
  | "blocked"
  | "resolved"
  | "closed";

/** Admin support board columns. */
export type TicketPipelineColumn = "not_started" | "working" | "blocked" | "resolved";
export type TicketPriority = "low" | "normal" | "high" | "urgent";
export type TicketCategory =
  | "bug"
  | "change_request"
  | "question"
  | "content_update"
  | "billing"
  | "account"
  | "other";
export type TicketMessageKind = "reply" | "internal_note" | "event";
export type TicketAuthorRole = "client" | "admin" | "system";
export type TicketAttachmentStatus = "pending" | "ready" | "rejected";

export type TicketRecord = {
  id: string;
  number: string;
  client_id: string;
  project_id: string | null;
  category: TicketCategory;
  title: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  assigned_to: string | null;
  task_id: string | null;
  created_by: string | null;
  last_message_at: string;
  client_last_read_at: string | null;
  studio_last_read_at: string | null;
  resolved_at: string | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type TicketMessageRecord = {
  id: string;
  ticket_id: string;
  client_id: string;
  author_id: string | null;
  author_role: TicketAuthorRole;
  kind: TicketMessageKind;
  body: string | null;
  event: Record<string, unknown> | null;
  created_at: string;
  edited_at: string | null;
  author_name?: string | null;
};

export type TicketAttachmentRecord = {
  id: string;
  ticket_id: string;
  message_id: string | null;
  client_id: string;
  uploaded_by: string | null;
  file_name: string;
  content_type: string;
  size_bytes: number;
  width: number | null;
  height: number | null;
  status: TicketAttachmentStatus;
  created_at: string;
  /** Never expose R2 keys to the browser — use download_url instead. */
  download_url?: string;
};

export type TicketListItem = TicketRecord & {
  project_name: string | null;
  company_name?: string;
  /** True when the studio sent the latest message after the client last read. */
  unread?: boolean;
};

export type TicketTimeSession = {
  id: string;
  ticket_id: string;
  client_id: string;
  user_id: string | null;
  started_at: string;
  stopped_at: string | null;
  note: string | null;
  created_at: string;
  user_name?: string | null;
};

export type TicketDetail = {
  ticket: TicketListItem;
  messages: (TicketMessageRecord & { attachments: TicketAttachmentRecord[] })[];
  /** Admin-only timed work sessions on this ticket. */
  timeSessions?: TicketTimeSession[];
  /** Sum of session durations in seconds (running sessions counted through now). */
  timeTotalSeconds?: number;
  /** Project task the studio created from this ticket, when there is one. */
  linkedTask?: { id: string; project_id: string; title: string; status: TaskStatus } | null;
};

export type ActionState = {
  error?: string;
  notice?: string;
  password?: string;
  /** The login the password belongs to (portal logins). */
  email?: string;
} | null;

/** Result of creating several app logins at once: one row per person, with their temporary password. */
export type GrantAccessState = {
  error?: string;
  created?: { email: string; name: string | null; password: string }[];
  skipped?: { email: string; reason: string }[];
} | null;

/** Dashboard quick-add task result; `projectId` is where the task landed. */
export type ClientTaskState = { error?: string; notice?: string; projectId?: string } | null;

/** Ticket actions also return ids so the browser can attach uploads to the new message. */
export type TicketActionState = {
  error?: string;
  notice?: string;
  ticketId?: string;
  messageId?: string;
  number?: string;
} | null;

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  role: Role;
  client_id: string | null;
};

export type ClientContact = {
  id: string;
  kind: ClientContactKind;
  value: string;
  label: string | null;
  sort_order: number;
};

export type ClientPerson = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: string;
  sort_order: number;
};

export type ClientRecord = {
  id: string;
  company_name: string;
  contact_name: string;
  email: string;
  phone: string | null;
  status: ClientStatus;
  plan_id: PlanId;
  plan_name: string;
  monthly_amount: number;
  currency: string;
  billing_notes: string | null;
  started_on: string | null;
  mp_customer_id: string | null;
  tax_id_type: TaxIdType | null;
  tax_id_number: string | null;
  contacts: ClientContact[];
  people: ClientPerson[];
  created_at: string;
  updated_at: string;
};

export type PaymentRecord = {
  id: string;
  client_id: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  paid_on: string | null;
  period_label: string | null;
  method: string | null;
  reference: string | null;
  notes: string | null;
  invoice_id: string | null;
  project_id?: string | null;
  mp_order_id: string | null;
  refunded_amount?: number;
  /** What the card was actually charged (MXN for the Mexico MP account) and the USD rate used. */
  charge_currency?: string | null;
  charge_amount?: number | null;
  fx_rate?: number | null;
  created_at: string;
};

export type PaymentMethodRecord = {
  id: string;
  client_id: string;
  mp_customer_id: string;
  mp_card_id: string;
  brand: string | null;
  last_four: string | null;
  exp_month: number | null;
  exp_year: number | null;
  holder_name: string | null;
  is_default: boolean;
  status: PaymentMethodStatus;
  created_at: string;
  updated_at: string;
};

export type InvoiceRecord = {
  id: string;
  client_id: string;
  payment_method_id: string | null;
  payment_id: string | null;
  number: string;
  title: string;
  description: string | null;
  amount: number;
  currency: string;
  billing_type: InvoiceBillingType;
  status: InvoiceStatus;
  period_label: string | null;
  due_on: string | null;
  next_charge_on: string | null;
  mp_order_id: string | null;
  project_id?: string | null;
  public_token?: string;
  sent_at: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
};

export type InvoiceListItem = InvoiceRecord & {
  company_name: string;
};

export type ReportRecord = {
  id: string;
  client_id: string;
  title: string;
  period_label: string;
  summary: string | null;
  traffic: string | null;
  campaigns: string | null;
  pipeline: string | null;
  actions: string | null;
  status: ReportStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ProjectRecord = {
  id: string;
  client_id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  started_on: string | null;
  due_on: string | null;
  budget: number | null;
  currency: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type ProjectListItem = ProjectRecord & {
  company_name: string;
};

export type PaymentListItem = PaymentRecord & {
  company_name: string;
};

export type PortalLogin = {
  id: string;
  email: string;
  full_name: string | null;
};

export type ClientListItem = ClientRecord & {
  latest_payment: Pick<
    PaymentRecord,
    "status" | "amount" | "currency" | "paid_on"
  > | null;
};

export type DirectoryStats = {
  active: number;
  collected: number;
  reports: number;
  projects: number;
  monthLabel: string;
};

export type ProjectTaskRecord = {
  id: string;
  project_id: string;
  client_id: string;
  title: string;
  details: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_on: string | null;
  completed_at: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type ProjectUpdateRecord = {
  id: string;
  project_id: string;
  client_id: string;
  kind: ProjectUpdateKind;
  body: string;
  visible_to_client: boolean;
  created_at: string;
  updated_at: string;
};

export type ProjectContractStatus = "pending" | "ready" | "rejected";

export type ProjectContractRecord = {
  id: string;
  project_id: string;
  client_id: string;
  uploaded_by: string | null;
  file_name: string;
  content_type: string;
  size_bytes: number;
  label: string | null;
  visible_to_client: boolean;
  status: ProjectContractStatus;
  created_at: string;
  /** Never expose R2 keys to the browser — use download_url instead. */
  download_url?: string;
  /** Phase 2 columns. Default to studio upload / no acceptance before the migration. */
  uploaded_by_role: "admin" | "client";
  requires_acceptance: boolean;
  acceptances: ContractAcceptance[];
};

export type ContractAcceptance = {
  id: string;
  contract_id: string;
  full_name: string;
  accepted_by: string | null;
  accepted_at: string;
};

export type UpdateFeedbackKind = "approved" | "changes_requested" | "comment";

export type UpdateFeedbackRecord = {
  id: string;
  update_id: string;
  project_id: string;
  client_id: string;
  author_id: string | null;
  author_name: string | null;
  kind: UpdateFeedbackKind;
  body: string | null;
  created_at: string;
};

export type PaymentRefundRecord = {
  id: string;
  payment_id: string;
  amount: number;
  currency: string;
  reason: string | null;
  source: "crm" | "mercadopago" | "manual";
  mp_refund_id: string | null;
  created_at: string;
};

export type MeetingRequestStatus = "pending" | "approved" | "declined" | "cancelled";

export type MeetingRequestRecord = {
  id: string;
  client_id: string;
  requested_by: string | null;
  requester_name: string | null;
  requester_email: string;
  title: string;
  description: string | null;
  duration_minutes: number;
  /** Proposed start times, ISO. */
  slots: { start: string }[];
  time_zone: string | null;
  status: MeetingRequestStatus;
  approved_start: string | null;
  decided_at: string | null;
  decline_reason: string | null;
  meet_link: string | null;
  created_at: string;
  company_name?: string;
};
