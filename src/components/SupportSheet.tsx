import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  LifeBuoy,
  Loader2,
  Paperclip,
  Plus,
  Send,
  X,
} from "lucide-react";
import type {
  ArionSupportAttachmentInput,
  ArionSupportTicket,
  ArionSupportTicketDetail,
} from "../native/arion";
import type { Language } from "../types";
import type { Translate, TranslationKey } from "../lib/i18n";
import { arion } from "../lib/arion";
import { Sheet } from "./ui/Sheet";

interface SupportSheetProps {
  open: boolean;
  onClose: () => void;
  language: Language;
  t: Translate;
  signedIn: boolean;
  onLogin: () => void;
  notify: (message: string) => void;
}

type View =
  | { mode: "list" }
  | { mode: "new" }
  | { mode: "detail"; ticket: ArionSupportTicketDetail };

interface PendingAttachment {
  filename: string;
  dataBase64: string;
  size: number;
}

const MAX_ATTACHMENT_BYTES = 2 * 1024 * 1024;

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("read_failed"));
    reader.readAsDataURL(file);
  });
}

function formatDate(value: string | null | undefined, language: Language): string {
  if (!value) return "";
  const date = new Date(value.includes("T") ? value : value.replace(" ", "T") + "Z");
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(language === "fa" ? "fa-IR" : "en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function statusLabel(t: Translate, status: string): string {
  return t(`support.status.${status}` as TranslationKey);
}

export function SupportSheet({ open, onClose, language, t, signedIn, onLogin, notify }: SupportSheetProps) {
  const [view, setView] = useState<View>({ mode: "list" });
  const [tickets, setTickets] = useState<ArionSupportTicket[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("normal");
  const [reply, setReply] = useState("");
  const [attachments, setAttachments] = useState<PendingAttachment[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const BackIcon = language === "fa" ? ArrowRight : ArrowLeft;
  const ForwardIcon = language === "fa" ? ChevronLeft : ChevronRight;

  const loadTickets = useCallback(async () => {
    if (!signedIn) return;
    setLoading(true);
    setError(null);
    try {
      setTickets(await arion.getSupportTickets());
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setLoading(false);
    }
  }, [signedIn, t]);

  useEffect(() => {
    if (!open) return;
    setView({ mode: "list" });
    setError(null);
    setSubject("");
    setDescription("");
    setPriority("normal");
    setReply("");
    setAttachments([]);
    if (signedIn) void loadTickets();
  }, [open, signedIn, loadTickets]);

  const openTicket = async (ticket: ArionSupportTicket) => {
    setBusy(true);
    setError(null);
    try {
      const detail = await arion.getSupportTicket(ticket.id);
      setView({ mode: "detail", ticket: detail });
      setReply("");
      setAttachments([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setBusy(false);
    }
  };

  const addFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const next: PendingAttachment[] = [...attachments];
    for (const file of Array.from(files)) {
      if (next.length >= 3) {
        notify(t("support.attachmentLimit"));
        break;
      }
      if (file.size > MAX_ATTACHMENT_BYTES) {
        notify(t("support.attachmentTooLarge"));
        continue;
      }
      try {
        const dataBase64 = await readAsDataUrl(file);
        next.push({ filename: file.name, dataBase64, size: file.size });
      } catch {
        notify(t("common.error"));
      }
    }
    setAttachments(next);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const submitTicket = async () => {
    const cleanSubject = subject.trim();
    const cleanDescription = description.trim();
    if (cleanSubject.length < 3 || cleanDescription.length === 0) {
      setError(t("common.error"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const input: ArionSupportAttachmentInput[] = attachments.map((item) => ({
        filename: item.filename,
        dataBase64: item.dataBase64,
      }));
      const created = await arion.submitSupportTicket(cleanSubject, cleanDescription, priority, input);
      arion.record("app_action", {
        action: "support_ticket_created",
        target: String(created.ticketNo).slice(0, 120),
        metadata: { priority, has_attachments: input.length > 0 },
      });
      notify(t("support.created"));
      setSubject("");
      setDescription("");
      setAttachments([]);
      await loadTickets();
      const detail = await arion.getSupportTicket(created.id);
      setView({ mode: "detail", ticket: detail });
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setBusy(false);
    }
  };

  const sendReply = async () => {
    if (view.mode !== "detail") return;
    const body = reply.trim();
    if (!body && attachments.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const input: ArionSupportAttachmentInput[] = attachments.map((item) => ({
        filename: item.filename,
        dataBase64: item.dataBase64,
      }));
      const updated = await arion.replySupportTicket(view.ticket.id, body, input);
      arion.record("app_action", {
        action: "support_ticket_replied",
        target: String(view.ticket.ticketNo).slice(0, 120),
        metadata: { has_attachments: input.length > 0, body_chars: body.trim().length },
      });
      setView({ mode: "detail", ticket: updated });
      setReply("");
      setAttachments([]);
      notify(t("support.replied"));
      void loadTickets();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setBusy(false);
    }
  };

  const subtitle =
    view.mode === "new"
      ? t("support.newTicket")
      : view.mode === "detail"
        ? `${view.ticket.ticketNo} · ${statusLabel(t, view.ticket.status)}`
        : t("support.subtitle");

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t("support.title")}
      subtitle={subtitle}
      closeLabel={t("common.close")}
      headerAction={
        view.mode !== "list" ? (
          <button
            type="button"
            onClick={() => {
              setView({ mode: "list" });
              setError(null);
            }}
            aria-label={t("common.back")}
            className="icon-btn mt-0.5 h-9 w-9"
          >
            <BackIcon size={16} />
          </button>
        ) : undefined
      }
    >
      {!signedIn ? (
        <div className="rounded-[20px] bg-[var(--accent-soft)] p-4 text-center">
          <LifeBuoy size={28} className="mx-auto text-[var(--accent)]" />
          <p className="mt-2 text-[12px] font-semibold leading-6 text-[var(--accent)]">{t("support.needAuth")}</p>
          <button type="button" onClick={onLogin} className="primary-btn mt-3 min-h-[44px] rounded-[14px] text-[12px] font-bold">
            {t("profile.connectArion")}
          </button>
        </div>
      ) : view.mode === "list" ? (
        <>
          <button
            type="button"
            onClick={() => {
              setView({ mode: "new" });
              setError(null);
            }}
            className="primary-btn min-h-[48px] rounded-[16px] text-[13px] font-bold"
          >
            <Plus size={17} />
            {t("support.newTicket")}
          </button>

          {error ? (
            <p className="mt-3 rounded-[14px] bg-[var(--danger-soft)] px-3.5 py-2.5 text-[11px] font-semibold text-[var(--danger)]">
              {error}
            </p>
          ) : null}

          <h3 className="mt-5 px-1 text-[11px] font-bold text-muted">{t("support.tickets")}</h3>
          {loading && tickets.length === 0 ? (
            <p className="py-8 text-center text-[12px] font-medium text-muted">{t("support.loading")}</p>
          ) : tickets.length === 0 ? (
            <div className="mt-2 rounded-[20px] border border-dashed border-[var(--line-strong)] px-5 py-10 text-center">
              <LifeBuoy size={26} className="mx-auto text-faint" />
              <p className="mt-2 text-[12px] font-semibold text-ink">{t("support.empty")}</p>
            </div>
          ) : (
            <div className="mt-2 space-y-2">
              {tickets.map((ticket) => (
                <button
                  key={ticket.id}
                  type="button"
                  onClick={() => void openTicket(ticket)}
                  disabled={busy}
                  className="soft-card flex w-full items-center gap-3 rounded-[18px] p-3.5 text-start pressable disabled:opacity-60"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[var(--accent-soft)] text-[var(--accent)]">
                    <LifeBuoy size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] font-bold text-ink">{ticket.subject}</span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-[9.5px] font-medium text-muted">
                      <span dir="ltr">{ticket.ticketNo}</span>
                      <span>·</span>
                      <span>{t("support.messages", { count: ticket.messagesCount })}</span>
                      <span>·</span>
                      <span>{formatDate(ticket.createdAt, language)}</span>
                    </span>
                  </span>
                  <span className={`badge shrink-0 ${ticket.status === "closed" ? "badge-muted" : ticket.status === "answered" ? "badge-success" : "badge-accent"}`}>
                    {statusLabel(t, ticket.status)}
                  </span>
                  <ForwardIcon size={14} className="shrink-0 text-faint" />
                </button>
              ))}
            </div>
          )}
        </>
      ) : view.mode === "new" ? (
        <div className="space-y-3">
          <label className="block">
            <span className="text-[11px] font-semibold text-muted">{t("support.subject")}</span>
            <input
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              maxLength={160}
              placeholder={t("support.subjectPlaceholder")}
              className="field-input mt-1.5"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-muted">{t("support.description")}</span>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={5}
              maxLength={5000}
              placeholder={t("support.descriptionPlaceholder")}
              className="textarea-field mt-1.5"
            />
          </label>
          <div>
            <span className="text-[11px] font-semibold text-muted">{t("support.priority")}</span>
            <div className="segmented mt-1.5">
              {(["low", "normal", "high", "urgent"] as const).map((value) => (
                <button key={value} type="button" data-active={priority === value} onClick={() => setPriority(value)}>
                  {t(`support.priority.${value}` as never)}
                </button>
              ))}
            </div>
          </div>

          <AttachmentPicker
            t={t}
            attachments={attachments}
            inputRef={fileInputRef}
            onPick={() => fileInputRef.current?.click()}
            onFiles={(files) => void addFiles(files)}
            onRemove={(index) => setAttachments((prev) => prev.filter((_, i) => i !== index))}
          />

          {error ? (
            <p className="rounded-[14px] bg-[var(--danger-soft)] px-3.5 py-2.5 text-[11px] font-semibold text-[var(--danger)]">
              {error}
            </p>
          ) : null}

          <button type="button" onClick={() => void submitTicket()} disabled={busy} className="primary-btn text-[14px] font-bold">
            {busy ? <Loader2 size={17} className="animate-spin" /> : <Send size={17} />}
            {t("support.submit")}
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="soft-card rounded-[18px] p-3.5">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-[13.5px] font-bold text-ink">{view.ticket.subject}</h3>
              <span className={`badge shrink-0 ${view.ticket.status === "closed" ? "badge-muted" : "badge-accent"}`}>
                {statusLabel(t, view.ticket.status)}
              </span>
            </div>
            <p className="mt-1 text-[9.5px] font-medium text-muted">
              <span dir="ltr">{view.ticket.ticketNo}</span> · {formatDate(view.ticket.createdAt, language)}
            </p>
          </div>

          <div className="space-y-2.5">
            {view.ticket.messages.map((message) => {
              const mine = message.senderType === "user";
              return (
                <div key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[86%] rounded-[18px] px-3.5 py-2.5 ${
                      mine
                        ? "bg-[var(--accent)] text-white"
                        : "soft-card text-ink"
                    }`}
                  >
                    <p className={`text-[9.5px] font-bold ${mine ? "text-white/75" : "text-muted"}`}>
                      {mine ? view.ticket.ticketNo : message.senderType === "owner" ? t("support.arionSupport") : message.senderName}
                    </p>
                    {message.body ? (
                      <p className="mt-1 whitespace-pre-wrap break-words text-[12px] leading-6">{message.body}</p>
                    ) : (
                      <p className="mt-1 text-[11px] italic opacity-70">{t("support.noBody")}</p>
                    )}
                    {message.attachments.length > 0 ? (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {message.attachments.map((att) => (
                          <span
                            key={att.id}
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[9px] font-semibold ${
                              mine ? "bg-white/20 text-white" : "bg-[var(--surface-2)] text-ink-soft"
                            }`}
                          >
                            <Paperclip size={10} />
                            {att.originalName} · {formatSize(att.sizeBytes)}
                          </span>
                        ))}
                      </div>
                    ) : null}
                    <p className={`mt-1 text-[8.5px] font-medium ${mine ? "text-white/65" : "text-faint"}`}>
                      {formatDate(message.createdAt, language)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {view.ticket.status === "closed" ? (
            <p className="rounded-[14px] bg-[var(--surface-2)] px-3.5 py-2.5 text-center text-[11px] font-semibold text-muted">
              {t("support.ticketClosed")}
            </p>
          ) : (
            <div className="soft-card rounded-[18px] p-3">
              <textarea
                value={reply}
                onChange={(event) => setReply(event.target.value)}
                rows={3}
                maxLength={5000}
                placeholder={t("support.replyPlaceholder")}
                className="textarea-field"
              />
              <AttachmentPicker
                t={t}
                attachments={attachments}
                inputRef={fileInputRef}
                onPick={() => fileInputRef.current?.click()}
                onFiles={(files) => void addFiles(files)}
                onRemove={(index) => setAttachments((prev) => prev.filter((_, i) => i !== index))}
              />
              {error ? (
                <p className="mt-2 rounded-[12px] bg-[var(--danger-soft)] px-3 py-2 text-[11px] font-semibold text-[var(--danger)]">
                  {error}
                </p>
              ) : null}
              <button
                type="button"
                onClick={() => void sendReply()}
                disabled={busy || (!reply.trim() && attachments.length === 0)}
                className="primary-btn mt-2 min-h-[44px] rounded-[14px] text-[12.5px] font-bold disabled:opacity-45"
              >
                {busy ? <Loader2 size={16} className="animate-spin" /> : <Send size={15} />}
                {t("support.send")}
              </button>
            </div>
          )}
        </div>
      )}
    </Sheet>
  );
}

function AttachmentPicker({
  t,
  attachments,
  inputRef,
  onPick,
  onFiles,
  onRemove,
}: {
  t: Translate;
  attachments: PendingAttachment[];
  inputRef: RefObject<HTMLInputElement | null>;
  onPick: () => void;
  onFiles: (files: FileList | null) => void;
  onRemove: (index: number) => void;
}) {
  return (
    <div className="mt-1">
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/png,image/jpeg,image/webp,application/pdf,text/plain"
        className="hidden"
        onChange={(event) => onFiles(event.target.files)}
      />
      <button type="button" onClick={onPick} className="chip">
        <Paperclip size={12} />
        {t("support.attach")}
      </button>
      <p className="mt-1 text-[9px] leading-4 text-muted">{t("support.attachHint")}</p>
      {attachments.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {attachments.map((item, index) => (
            <span key={`${item.filename}-${index}`} className="chip">
              <Paperclip size={10} />
              <span className="max-w-[140px] truncate">{item.filename}</span>
              <button type="button" onClick={() => onRemove(index)} aria-label={t("common.delete")} className="text-muted">
                <X size={11} />
              </button>
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
