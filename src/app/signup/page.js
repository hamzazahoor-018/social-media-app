"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function SignUp() {
    const router = useRouter();
    const [supabase] = useState(() => createClient());

    const [formDetails, setFormDetails] = useState({
        name: "",
        email: "",
        password: "",
    });
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);
    
    const handleSignUp = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");
        setLoading(true);

        try {
            const { error: signUpError, data } = await supabase.auth.signUp({
                email: formDetails.email,
                password: formDetails.password,
                options: { data: { full_name: formDetails.name } },
            });

            if (signUpError) throw signUpError;
            
            if (data.user) {
                await supabase.from("profiles").insert({ 
                    id: data.user.id, 
                    name: formDetails.name,
                    email: formDetails.email
                }).select();
            }

            setSuccess("Account created! Redirecting to feed...");
            setFormDetails({ name: "", email: "", password: "" });
            
            setTimeout(() => {
                router.replace("/feed");
            }, 1500);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return ( 
        <div className="flex items-center justify-center min-h-screen bg-gradient-to-b from-blue-50 to-indigo-100">
            <Card className="w-full max-w-md shadow-lg border-0">
                <CardHeader className="space-y-2 bg-gradient-to-r from-indigo-50 to-blue-50 border-b">
                    <CardTitle className="text-2xl">Join Us</CardTitle>
                    <CardDescription>Create a new account to get started</CardDescription>
                </CardHeader>
                <CardContent className="pt-6">
                    <form onSubmit={handleSignUp} className="space-y-4">
                        {error && (
                            <Alert variant="destructive">
                                <AlertDescription>{error}</AlertDescription>
                            </Alert>
                        )}
                        {success && (
                            <Alert className="border-green-500 bg-green-50">
                                <AlertDescription className="text-green-800">{success}</AlertDescription>
                            </Alert>
                        )}
                        <div className="space-y-2">
                            <Label htmlFor="name">Full Name</Label>
                            <Input
                                id="name"
                                type="text"
                                placeholder="John Doe"
                                value={formDetails.name}
                                onChange={(e) => setFormDetails({...formDetails, name: e.target.value})}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="your@email.com"
                                value={formDetails.email}
                                onChange={(e) => setFormDetails({...formDetails, email: e.target.value})}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="password">Password</Label>
                            <Input
                                id="password"
                                type="password"
                                placeholder="••••••••"
                                value={formDetails.password}
                                onChange={(e) => setFormDetails({...formDetails, password: e.target.value})}
                                required
                            />
                        </div>
                        <Button type="submit" className="w-full bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-semibold" disabled={loading}>
                            {loading ? "Creating account..." : "Sign Up"}
                        </Button>
                    </form>

                    <div className="mt-6 border-t pt-6">
                        <p className="text-center text-sm text-gray-600">
                            Already have an account?{" "}
                            <Link href="/login" className="text-indigo-600 font-semibold hover:text-indigo-700 hover:underline">
                                Sign in
                            </Link>
                        </p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
      