"use client";

import { useState } from "react";
import useSupabase from "../hooks/useSupabase";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle2 } from "lucide-react";

export default function ForgotPassword() {
    const supabase = useSupabase();
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);

    const handleReset = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const { error } = await supabase.auth.resetPasswordForEmail(email, {
                redirectTo: process.env.REDIRECT_URI,
            });

            if (error) throw error;
            setSuccess(true);
            setEmail("");
        } catch (err) {
            setError(err.message || "Failed to send reset email");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-gradient-to-b from-blue-50 to-indigo-100">
            <Card className="w-full max-w-md shadow-lg border-0">
                <CardHeader className="space-y-2 bg-gradient-to-r from-indigo-50 to-blue-50 border-b">
                    <CardTitle className="text-2xl">Reset Password</CardTitle>
                    <CardDescription>Enter your email to receive a password reset link</CardDescription>
                </CardHeader>
                <CardContent className="pt-6">
                    {success ? (
                        <div className="space-y-4">
                            <div className="flex flex-col items-center justify-center space-y-4 py-8">
                                <div className="rounded-full bg-green-100 p-4">
                                    <CheckCircle2 className="h-8 w-8 text-green-600" />
                                </div>
                                <div className="text-center space-y-2">
                                    <h3 className="font-semibold text-gray-900">Check your email</h3>
                                    <p className="text-sm text-gray-600">
                                        We've sent a password reset link to <span className="font-medium">{email}</span>
                                    </p>
                                </div>
                            </div>
                            <Button 
                                onClick={() => setSuccess(false)} 
                                className="w-full bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-semibold"
                            >
                                Send Another Email
                            </Button>
                        </div>
                    ) : (
                        <form onSubmit={handleReset} className="space-y-4">
                            {error && (
                                <Alert variant="destructive">
                                    <AlertDescription>{error}</AlertDescription>
                                </Alert>
                            )}
                            <div className="space-y-2">
                                <Label htmlFor="email">Email Address</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    placeholder="your@email.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>
                            <Button 
                                type="submit" 
                                className="w-full bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-semibold" 
                                disabled={loading}
                            >
                                {loading ? "Sending..." : "Send Reset Link"}
                            </Button>
                        </form>
                    )}

                    <div className="mt-6 border-t pt-6">
                        <p className="text-center text-sm text-gray-600">
                            Remember your password?{" "}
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