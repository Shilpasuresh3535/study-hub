import { createApp } from "./src/app.js";

const PORT = Number(process.env.PORT || 4000);
const app = createApp();

app.listen(PORT, () => {
  console.log(`StudyHub backend listening on http://localhost:${PORT}`);
});
