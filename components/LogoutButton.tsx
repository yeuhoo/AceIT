"use client";

import { Button } from "@/components/ui/button";

export default function LogoutButton() {
  return (
    <a href="/api/logout">
      <Button type="button" variant="outline">
        Logout
      </Button>
    </a>
  );
} 