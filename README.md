# میز خدا — دستیار گردانندهٔ مافیا

ابزاری برای کسی که بازی مافیا را می‌گرداند: ساخت بازی، پخش نقش، ترتیب بیداری شب، رأی‌گیری و ثبت اتهام‌ها، همه روی یک گوشی.

نسخهٔ زنده: https://maryamjaberi.github.io/mafia/

## چه دارد

- سناریوهای آماده از ۶ تا ۱۸ نفر (کلاسیک، پدرخوانده، زودیاک، بازپرس، تکاور و ناتو و …)
- راهنمای گام‌به‌گام شب و روز برای گرداننده
- جدول و نمودار اتهام‌ها
- صدای شب
- پیوستن بازیکن‌ها با کد QR و مشاور هوش مصنوعی: فقط وقتی سرور روشن است

## دو شکل اجرا

| شکل | دستور | چه کار می‌کند |
|---|---|---|
| با سرور | `npm run dev` | همه‌چیز، از جمله اتاق چنددستگاهی و مشاور |
| بدون سرور (گیت‌هاب) | `npm run build:pages` | فقط حالت تک‌دستگاه؛ اتاق و مشاور خاموش‌اند |

## تست‌ها

`npm test` (Vitest، پوشهٔ `tests/`) و `npm run lint` (بررسی نوع‌ها). وضعیت تست‌ها و فهرست تست‌هایی که باید نوشته شوند (به ترتیب اهمیت) در [STATUS.md](STATUS.md#what-is-half-done) است.

## امنیت

[SECURITY.md](SECURITY.md) را ببینید.

## Project docs

- [STATUS.md](STATUS.md) — what works, what is half-done, known issues (English)
- [GOALS.md](GOALS.md) — proposed goals (**draft**, not yet approved by Maryam)
- [ROADMAP.md](ROADMAP.md) — placeholder until GOALS.md is approved
- [AGENTS.md](AGENTS.md) — rules for every AI tool working on this repo ([CLAUDE.md](CLAUDE.md) and [GEMINI.md](GEMINI.md) point to it)
- [SECURITY.md](SECURITY.md) — security policy
- [docs/project-brief.fa.md](docs/project-brief.fa.md) — project brief: goal, firm decisions (Persian)
- [docs/STATE_MACHINES.md](docs/STATE_MACHINES.md) — map of the app's state machines
- [docs/claude-code-prompt.md](docs/claude-code-prompt.md) — starter prompt for Claude Code sessions (Persian)

---

## دربارهٔ این پروژه (فارسی)

<div dir="rtl" align="right">

میز خدا (Mafia Host OS) — اپ گرداندن بازی مافیا با معماری کاملاً داده‌محور.

هدف، وضعیت امروز، تصمیم‌های قطعی، قدم بعدی و کارهای منتظر: [`docs/project-brief.fa.md`](docs/project-brief.fa.md)

</div>
