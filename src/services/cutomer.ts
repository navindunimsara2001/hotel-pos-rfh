import { Customer } from "../models"

export const getAllCustomers = async () => {
  // TODO: paginate
  return (await  Customer.find()).map(i => i.toJSON())
}
