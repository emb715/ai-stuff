// The demo's effects: say what would happen, do nothing irreversible.
import type { Effects } from "../app/effects";
import { toast } from "../design-system";

export const demoEffects: Effects = {
  redirect(url, purpose) {
    toast(`Demo: would leave the app for ${url} (${purpose}).`);
  },
  openWindow(url, purpose) {
    toast(`Demo: would open ${url} in a new tab (${purpose}).`);
  },
  async copy(text, label) {
    toast(`Demo: would copy the ${label} (${text.length} characters).`);
  },
  email(to, subject) {
    toast(`Demo: would open an email to ${to}: "${subject}".`);
  },
  download(url, filename) {
    toast(`Demo: would download ${filename} from ${url}.`);
  },
};
