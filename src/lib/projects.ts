import type {CustomerContact} from "@/lib/customers";

export interface Project {
  id: string;
  name: string;
  customerId: string;
  customer: {id: string; name: string};
}

export interface ProjectDetail extends Project {
  contacts: CustomerContact[];
  createdAt: string;
  updatedAt: string;
  createdBy: {name: string} | null;
  updatedBy: {name: string} | null;
}
