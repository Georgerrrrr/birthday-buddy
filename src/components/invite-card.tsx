"use client";

import { Check, Copy, MessageCircle, Share2, UserPlus } from "lucide-react";
import { startTransition, useActionState, useState } from "react";
import { regenerateInviteLink, saveMyName, saveOwnBirthday } from "@/app/actions/invite";
import { DatePicker } from "@/components/date-wheel";
import { useLocale } from "@/lib/i18n/client";
import { inviteDicts } from "@/lib/i18n/invite";

export function InviteCard({ origin, code, userName, nameConfirmed, birthday }: {
  origin: string;
  code: string;
  userName: string;
  nameConfirmed: boolean;
  birthday: { day: number; month: number; year: number | null } | null;
}) {
  const locale = useLocale();
  const t = inviteDicts[locale];
  const [state, action, pending] = useActionState(saveOwnBirthday, undefined);
  const [msgr, setMsgr] = useState(false);
  const [copied, setCopied] = useState(false);
  const [nameState, nameAction, namePending] = useActionState(saveMyName, undefined);
  const nameOk = nameConfirmed || nameState?.ok;
  const [nm, setNm] = useState(userName);
  const ready = Boolean(birthday) || state?.ok;
  const sendName = nameState?.ok ? nm.trim() : userName;
  const link = () => `${origin}/${locale}/join/${code}`;
  const text = () => `${t.shareText(sendName)}\n${link()}`;

  const copy = async () => {
    await navigator.clipboard.writeText(link());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section className="card mt-8" aria-labelledby="invite-title">
      <h2 id="invite-title" className="flex items-center gap-2 text-xl font-extrabold"><UserPlus size={22} aria-hidden />{t.cardTitle}</h2>
      <p className="mt-1 text-sm text-muted">{t.cardLead}</p>
      {!nameOk ? (
        <form
          className="mt-4 space-y-3"
          onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => nameAction(fd)); }}
        >
          <label className="label" htmlFor="myName">{t.myName}</label>
          <input id="myName" name="myName" className="input" value={nm} onChange={(e) => setNm(e.target.value)} autoComplete="name" />
          <p className="text-xs text-muted">{t.myNameHint}</p>
          <button className="btn-primary w-full py-3" disabled={namePending}>{t.save}</button>
        </form>
      ) : !ready ? (
        <form
          className="mt-4 space-y-3"
          onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => action(fd)); }}
        >
          <p className="text-sm font-bold">{t.needBirthday}</p>
          <DatePicker name={userName} />
          <button className="btn-primary w-full py-3" disabled={pending}>{t.save}</button>
        </form>
      ) : (
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          <button type="button" onClick={copy} className="btn bg-soft py-3 text-on-soft">
            {copied ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}{copied ? t.copied : t.copy}
          </button>
          <button
            type="button"
            className="btn-primary py-3"
            onClick={() => {
              if (navigator.share) navigator.share({ text: text() }).catch(() => {});
              else window.open(`https://wa.me/?text=${encodeURIComponent(text())}`, "_blank", "noopener");
            }}
          >
            <Share2 size={18} aria-hidden />{t.share}
          </button>
          <a
            className="btn bg-soft py-3 text-on-soft"
            href={`fb-messenger://share/?link=${encodeURIComponent(origin + "/" + locale + "/join/" + code)}`}
            onClick={async (e) => {
              // No Messenger app (desktop): copy the text so it can be pasted into any chat.
              if (!/Android|iPhone|iPad/i.test(navigator.userAgent)) {
                e.preventDefault();
                await navigator.clipboard.writeText(text());
                window.open("https://www.messenger.com/", "_blank", "noopener");
                setMsgr(true);
              }
            }}
          >
            <MessageCircle size={18} aria-hidden />{msgr ? t.messengerPaste : t.messenger}
          </a>
          <a
            className="btn bg-soft py-3 text-on-soft"
            target="_blank"
            rel="noopener"
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(origin + "/" + locale + "/join/" + code)}`}
          >
            <Share2 size={18} aria-hidden />{t.facebook}
          </a>
        </div>
      )}
      {ready && (
        <button
          type="button"
          className="mt-3 text-xs text-muted underline"
          onClick={() => { if (window.confirm(t.newLinkHint)) startTransition(() => regenerateInviteLink()); }}
        >
          {t.newLink}
        </button>
      )}
    </section>
  );
}
