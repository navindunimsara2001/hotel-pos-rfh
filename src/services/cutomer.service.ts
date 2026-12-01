import { Customer } from "@models/customer.model"

export const getAllCustomers = async () => {
  // TODO: paginate
  return (await  Customer.find()).map(i => i.toJSON())
}
