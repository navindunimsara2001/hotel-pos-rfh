import Customer, { type CustomerDocument } from "@models/customer.model";
import type { QueryFilter } from "mongoose";
import {
  type CustomerRequest,
  listCustomersParamsDto,
  type ListCustomersParams,
} from "@dto/customer.dto";
import type { Paginated } from "@dto/paginated.dto";

export const getCustomers = async (
  rawParams: Partial<ListCustomersParams> = {},
): Promise<Paginated<CustomerDocument>> => {
  const params = listCustomersParamsDto.parse(rawParams);

  const page = params.page;
  const limit = params.limit;
  const skip = (page - 1) * limit;

  const search = params.search?.trim();
  const filter: QueryFilter<CustomerDocument> = {};
  if (search) {
    const regex = { $regex: new RegExp(search, "i") };
    filter.$or = [{ fullName: regex }, { phone: regex }, { email: regex }];
  }

  const sortOrder = params.sortOrder === "desc" ? -1 : 1;
  const sort: Record<string, 1 | -1> = { [params.sortBy]: sortOrder };

  const [rawCustomers, total] = await Promise.all([
    Customer.find(filter).sort(sort).skip(skip).limit(limit),
    Customer.countDocuments(filter),
  ]);

  return {
    data: rawCustomers.map(v => v.toJSON({flattenObjectIds: true, flattenMaps: true})),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};

export const getAllCustomers = async (): Promise<CustomerDocument[]> => {
  const { data } = await getCustomers({ limit: 1000 });
  return data;
};

export const getCustomerById = async (
  id: string,
): Promise<CustomerDocument | null> => {
  const docs = await Customer.find({ _id: id }).limit(1).lean();
  return docs[0];
};

export const createCustomer = async (
  input: CustomerRequest,
): Promise<CustomerDocument> => {
  return (await Customer.create(input)).toJSON({flattenObjectIds: true, flattenMaps: true});
};

export const updateCustomer = async (
  id: string,
  input: Partial<CustomerRequest>,
): Promise<CustomerDocument | null| undefined> => {
  const customer = await Customer.findByIdAndUpdate(id, input, {
    returnDocument: 'after'
  });

  return customer?.toJSON({flattenObjectIds: true, flattenMaps: true});
};

export const deleteCustomer = async (id: string): Promise<boolean> => {
  const result = await Customer.deleteOne({ _id: id });
  return result.deletedCount === 1;
};
