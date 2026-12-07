import { defineAction } from 'astro:actions';
import greetingDto from '@dto/greeting.dto';
import customerActions from "@actions/customers";
import catalogItemActions from "@actions/catalog-items";
import stayActions from "@actions/stays";

 export const server = {
  ...customerActions,
  ...catalogItemActions,
  ...stayActions,
  getGreeting: defineAction({
    input: greetingDto,
    handler: async (input) => {
      return `Hello, ${input.name}!`
    }
  })
}
