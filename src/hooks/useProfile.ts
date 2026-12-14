import { useQuery } from "@tanstack/react-query";
import { userService } from "@/services/userService";

/** Cùng khóa cache với trang Cài đặt */
export const useProfile = (enabled = true) =>
  useQuery({ queryKey: ["user", "profile"], queryFn: userService.getProfile, staleTime: 60 * 1000, enabled });
