import { createResearchHandler } from "../core/research-service.mjs";

const research = createResearchHandler();

export default {
  fetch(request) {
    return research(request);
  },
};
