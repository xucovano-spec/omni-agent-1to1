# 06 — $0/თვეში Self-Hosted სტეკი: Zapier MCP + HITL + Tailscale Private Mobile

ვიდეოს (`Zip / Zip Line` არქიტექტურა) მიხედვით, $200/თვეში გამოწერის ნაცვლად შენს კომპიუტერზე ეშვება სრული აგენტი, რომელსაც ტელეფონიდან ნებისმიერი ადგილიდან წერ:

## ნაბიჯი 1 — ლოკალური ძრავა (Mac / Windows / Linux)
- Antigravity ააწყობს Next.js + Node Worker სერვერს (`HOST=0.0.0.0`, `PORT=3000`) SQLite WAL ბაზით (არ სჭირდება ფასიანი ქლაუდ ჰოსტინგი).

## ნაბიჯი 2 — Zapier MCP + HITL ნებართვის ბარათები
- შეაერთე **Zapier MCP** (`ZAPIER_MCP_URL` + `ZAPIER_MCP_API_KEY`) — ერთი კონექტორით აგენტი იღებს წვდომას **Gmail, Google Drive, Notion, Google Calendar, Slack** და 7,000+ აპზე.
- ნებისმიერი სენსიტიური ქმედება (მეილის გაგზავნა, ფაილების წაშლა, შეძენა) ავტომატურად ჩერდება და ჩატში აგდებს 1:1 HITL ბარათს:
  - *"Send this email? To Sam: December invoice"* → `[No]` / `[Approve]`
  - *"Delete 3 old files? From your Downloads"* → `[No]` / `[Approve]`

## ნაბიჯი 3 — Tailscale (100% უფასო დაშიფრული კავშირი ტელეფონთან)
1. დააყენე **Tailscale** კომპიუტერზე და ტელეფონზე (iOS/Android) — იგივე ანგარიშით.
2. ჩართე MagicDNS და გაუშვი ერთი ბრძანება კომპიუტერზე:
   ```bash
   tailscale serve --bg 3000
   ```
3. ტელეფონის ბრაუზერში გახსენი `https://<your-pc-name>.<your-tailnet>.ts.net` და დაამატე **Add to Home Screen** (PWA აპი).
4. **უსაფრთხოება:** საიტი საერთოდ არ არის საჯარო ინტერნეტში — მასზე წვდომა გაქვს მხოლოდ შენს პირად WireGuard Tailnet-ში!
