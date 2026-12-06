import type { Document } from "mongoose";

export const localDateKey = () => {
  const date = new Date();
  const d = date.getDate();
  const m = date.getMonth() + 1; //Month from 0 to 11
  const y = date.getFullYear();
  return "" + y + (m <= 9 ? "0" + m : m) + (d <= 9 ? "0" + d : d);
};

export const toJSON = <T>(v?: Document<T> | Document<T>[] | null) => {
  if (Array.isArray(v)) {
    return v.map((i) =>
      i.toJSON({ flattenObjectIds: true, flattenMaps: true }),
    );
  }

  return v?.toJSON({ flattenObjectIds: true, flattenMaps: true });
};
