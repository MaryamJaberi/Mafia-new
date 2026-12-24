# میز خدا — دستیار گردانندهٔ مافیا

ابزاری برای کسی که بازی مافیا را می‌گرداند: ساخت بازی، پخش نقش، ترتیب بیداری شب، رأی‌گیری و ثبت اتهام‌ها، همه روی یک گوشی.

نسخهٔ زنده: https://maryamjaberi.github.io/mafia/

## چه دارد

- سناریوهای آماده از ۶ تا ۱۸ نفر (کلاسیک، پدرخوانده، زودیاک، بازپرس، تکاور و ناتو و …)
- راهنمای گام‌به‌گام شب و روز برای گرداننده
- جدول و نمودار اتهام‌ها
- صدای شب
- جدول تلاقی نقش‌ها برای ۱۷ سناریو

برای گرداندن بازی به حساب کاربری نیاز نیست. نام بازیکن‌ها و نقش‌ها در مرورگر همان گوشی می‌مانند.

اگر وسط بازی صفحه بسته یا تازه شود، بازی در همان مرورگر می‌ماند. در صفحهٔ اول دکمهٔ «بازگشت به بازی» را بزنید.

## دو شکل اجرا

| شکل | دستور | چه کار می‌کند |
|---|---|---|
| بدون سرور (سایت زنده) | `npm run build:pages` | محصول اصلی: همه‌چیز روی یک گوشی |
| با سرور (کنار گذاشته شده) | `npm run dev` | اتاق چنددستگاهی و مشاور Gemini. طبق [تصمیم ۴ دسامبر](GOALS.md#decisions-2026-12-04) توسعه داده نمی‌شود. |

## تست‌ها

`npm test` (Vitest، پوشهٔ `tests/`) و `npm run lint` (بررسی نوع‌ها). ۱۰ تست از ۱۱۹ تست فقط با سرور روشن چیزی را بررسی می‌کنند. وضعیت تست‌ها و فهرست تست‌هایی که باید نوشته شوند (به ترتیب اهمیت) در [STATUS.md](STATUS.md#what-is-half-done) است.

## امنیت

[SECURITY.md](SECURITY.md) را ببینید.

## Project docs

- [STATUS.md](STATUS.md) — what works, what is half-done, known issues (English)
- [GOALS.md](GOALS.md) — goals (approved 2026-12-04)
- [ROADMAP.md](ROADMAP.md) — milestones and issues with effort estimates
- [PARTNERS.md](PARTNERS.md) — partner card (Persian)
- [AGENTS.md](AGENTS.md) — rules for every AI tool working on this repo ([CLAUDE.md](CLAUDE.md) and [GEMINI.md](GEMINI.md) point to it)
- [SECURITY.md](SECURITY.md) — security policy
- [docs/project-brief.fa.md](docs/project-brief.fa.md) — project brief: goal, firm decisions (Persian)
- [docs/STATE_MACHINES.md](docs/STATE_MACHINES.md) — map of the app's state machines
- [docs/claude-code-prompt.md](docs/claude-code-prompt.md) — starter prompt for Claude Code sessions (Persian)

---

## دربارهٔ این پروژه (فارسی)

<div dir="rtl" align="right">

میز خدا (Mafia Host OS) — برنامهٔ گرداندن بازی مافیا. سناریوها و نقش‌ها داده‌اند؛ جدا کردن کامل داده از کد هنوز در [نقشهٔ راه](ROADMAP.md) است.

هدف، وضعیت امروز، تصمیم‌های قطعی، قدم بعدی و کارهای منتظر: [`docs/project-brief.fa.md`](docs/project-brief.fa.md)

</div>
