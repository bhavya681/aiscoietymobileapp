import { useQuery } from "@tanstack/react-query";

import {
  getCollectionReport,
  getMemberOutstandingReport,
  getAgingReport,
} from "@/api/reports";

export const reportKeys = {
  all: ["reports"] as const,
  collection: ["reports", "collection"] as const,
  memberOutstanding: ["reports", "member-outstanding"] as const,
  aging: ["reports", "aging"] as const,
};

export function useCollectionReport() {
  return useQuery({
    queryKey: reportKeys.collection,
    queryFn: getCollectionReport,
    staleTime: 5 * 60 * 1000,
  });
}

export function useMemberOutstandingReport() {
  return useQuery({
    queryKey: reportKeys.memberOutstanding,
    queryFn: getMemberOutstandingReport,
    staleTime: 5 * 60 * 1000,
  });
}

export function useAgingReport() {
  return useQuery({
    queryKey: reportKeys.aging,
    queryFn: getAgingReport,
    staleTime: 5 * 60 * 1000,
  });
}
