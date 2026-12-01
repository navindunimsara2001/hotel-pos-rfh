import { z } from "astro/zod";

const greetingDto = z.object({
  name: z.string(),
});

export default greetingDto;
