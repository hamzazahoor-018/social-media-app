"use client";

import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";

export default function Home() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [supabase] = useState(() => createClient());
  const router = useRouter();

  //use linter
  
  useEffect(() => {
    const checkUser = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        console.log("check2");

        if (user) {
          console.log("User data:", user);
          setData(user);
          router.replace("/feed");
        } else {
          console.log("No user data found");
          router.replace("/login");
        }
      } catch (error) {
        console.error("Error checking user:", error);
        router.replace("/login");
      } finally {
        setLoading(false);
      }
    };
    
    checkUser();
  }, [supabase, router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-gray-600">Loading...</p>
      </div>
    );
  }

  return (
    <>
      <h1>This is main page</h1>
    </>
  );
}
