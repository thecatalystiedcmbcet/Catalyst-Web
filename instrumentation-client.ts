import { initBotId } from "botid/client/core";

// Routes listed here get BotID's invisible challenge headers attached on the client.
// Each one must also call checkBotId() on the server.
initBotId({
  protect: [{ path: "/api/contact", method: "POST" }],
});
