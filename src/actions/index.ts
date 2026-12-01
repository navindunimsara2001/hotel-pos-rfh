import { defineAction } from 'astro:actions';
import greetingDto from '@dto/greeting.dto';

export const server = {
  getGreeting: defineAction({
    input: greetingDto,
    handler: async (input) => {
      return `Hello, ${input.name}!`
    }
  })
}
