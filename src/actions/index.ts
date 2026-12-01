import { defineAction } from 'astro:actions';
import greetingDto from '@dto/greeting.dto';
import customerActions from "@actions/customers";

export const server = {
  ...customerActions,
  getGreeting: defineAction({
    input: greetingDto,
    handler: async (input) => {
      return `Hello, ${input.name}!`
    }
  })
}
