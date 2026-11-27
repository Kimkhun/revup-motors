// Runs once when the Next.js server starts: boot the Telegram bot alongside the website.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startBot } = await import("./lib/bot");
    void startBot();
  }
}
