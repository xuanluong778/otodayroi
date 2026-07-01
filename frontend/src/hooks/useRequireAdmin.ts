"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { getToken } from "@/lib/auth";
import type { User } from "@/lib/types";

export function useRequireAdmin() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login?next=/admin");
      return;
    }
    api
      .me()
      .then((u) => {
        if (u.role !== "admin") {
          setForbidden(true);
          return;
        }
        setUser(u);
      })
      .catch(() => router.replace("/login?next=/admin"))
      .finally(() => setLoading(false));
  }, [router]);

  return { user, loading, forbidden };
}
