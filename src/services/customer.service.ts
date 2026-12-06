import Customer, { type CustomerDocument } from "@models/customer.model";
import type { QueryFilter } from "mongoose";
import {
  type CustomerRequest,
  listCustomersParamsDto,
  type ListCustomersParams,
} from "@dto/customer.dto";
import type { Paginated } from "@dto/paginated.dto";
import { paginate } from "@lib/pagination";
import { toJSON } from "@lib/util";

export const getCustomers = async (
  rawParams: Partial<ListCustomersParams> = {},
): Promise<Paginated<CustomerDocument>> => {
  const params = listCustomersParamsDto.parse(rawParams);

  const search = params.search?.trim();
  const filter: QueryFilter<CustomerDocument> = {};
  if (search) {
    const regex = { $regex: new RegExp(search, "i") };
    filter.$or = [{ fullName: regex }, { phone: regex }, { email: regex }];
  }

  const sortOrder = params.sortOrder === "desc" ? -1 : 1;
  const sort: Record<string, 1 | -1> = { [params.sortBy]: sortOrder };

  const paginated = await paginate(Customer, params, filter, sort);

  return {
    ...paginated,
    data: toJSON(paginated.data)
  };
};


export const getCustomerById = async (
  id: string,
): Promise<CustomerDocument | null> => {
  const docs = await Customer.find({ _id: id }).limit(1).lean();
  return toJSON(docs[0]);
};

export const createCustomer = async (
  input: CustomerRequest,
): Promise<CustomerDocument> => {
  return toJSON(await Customer.create(input));
};

export const updateCustomer = async (
  id: string,
  input: Partial<CustomerRequest>,
): Promise<CustomerDocument | null| undefined> => {
  const customer = await Customer.findByIdAndUpdate(id, input, {
    returnDocument: 'after'
  });

  return toJSON(customer);
};

export const deleteCustomer = async (id: string): Promise<boolean> => {
  const result = await Customer.deleteOne({ _id: id });
  return result.deletedCount === 1;
};
