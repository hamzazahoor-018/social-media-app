"use client";

import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ArrowLeft, CheckCircle2, AlertCircle } from "lucide-react";

export default function EditProfile() {
    const [supabase] = useState(() => createClient());
    const router = useRouter();
    const [user, setUser] = useState(null);
    const [profile, setProfile] = useState(null);
    const [formData, setFormData] = useState({
        name: "",
        bio: "",
        location: ""
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState({ type: "", text: "" });

    useEffect(() => {
        fetchUserProfile();
    }, [supabase]);

    const fetchUserProfile = async () => {
        try {
            setLoading(true);
            const { data: { user: authUser } } = await supabase.auth.getUser();
            
            if (!authUser) {
                router.push("/login");
                return;
            }

            setUser(authUser);

            const { data: profileData, error } = await supabase
                .from("profiles")
                .select("*")
                .eq("id", authUser.id)
                .single();

            if (error && error.code !== 'PGRST116') throw error;

            const profileInfo = profileData || { id: authUser.id, name: authUser.email, bio: "", location: "" };
            setProfile(profileInfo);
            setFormData({
                name: profileInfo.name || "",
                bio: profileInfo.bio || "",
                location: profileInfo.location || ""
            });
        } catch (error) {
            console.error("Error fetching profile:", error);
            setMessage({ type: "error", text: "Failed to load profile" });
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        setMessage({ type: "", text: "" });

        try {
            if (!formData.name.trim()) {
                setMessage({ type: "error", text: "Name is required" });
                setSaving(false);
                return;
            }

            const { error } = await supabase
                .from("profiles")
                .upsert({
                    id: user.id,
                    name: formData.name,
                    bio: formData.bio,
                    location: formData.location,
                    email: user.email,
                    updated_at: new Date().toISOString()
                });

            if (error) throw error;

            setMessage({ type: "success", text: "Profile updated successfully!" });
            setTimeout(() => {
                router.push("/profile");
            }, 1500);
        } catch (error) {
            console.error("Error saving profile:", error);
            setMessage({ type: "error", text: error.message || "Failed to save profile" });
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 p-4 flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading profile...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 p-4">
            <div className="max-w-2xl mx-auto">
                {/* Back Button */}
                <Button 
                    variant="ghost"
                    onClick={() => router.back()}
                    className="mb-6 text-gray-600 hover:text-gray-900"
                >
                    <ArrowLeft size={20} className="mr-2" />
                    Back to Profile
                </Button>

                {/* Edit Form Card */}
                <Card className="shadow-lg border-0">
                    <CardHeader className="bg-gradient-to-r from-indigo-50 to-blue-50 border-b">
                        <CardTitle className="text-2xl">Edit Profile</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-6">
                        <form onSubmit={handleSave} className="space-y-6">
                            {/* Message Alert */}
                            {message.text && (
                                <Alert className={message.type === "success" ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"}>
                                    <div className="flex items-center gap-2">
                                        {message.type === "success" ? (
                                            <CheckCircle2 size={18} className="text-green-600" />
                                        ) : (
                                            <AlertCircle size={18} className="text-red-600" />
                                        )}
                                        <AlertDescription className={message.type === "success" ? "text-green-600" : "text-red-600"}>
                                            {message.text}
                                        </AlertDescription>
                                    </div>
                                </Alert>
                            )}

                            {/* Name Field */}
                            <div className="space-y-2">
                                <Label htmlFor="name" className="text-sm font-medium">
                                    Full Name *
                                </Label>
                                <Input
                                    id="name"
                                    name="name"
                                    type="text"
                                    placeholder="Enter your full name"
                                    value={formData.name}
                                    onChange={handleInputChange}
                                    className="border-gray-300"
                                    required
                                />
                            </div>

                            {/* Bio Field */}
                            <div className="space-y-2">
                                <Label htmlFor="bio" className="text-sm font-medium">
                                    Bio
                                </Label>
                                <Textarea
                                    id="bio"
                                    name="bio"
                                    placeholder="Tell us about yourself..."
                                    value={formData.bio}
                                    onChange={handleInputChange}
                                    className="border-gray-300 min-h-24 resize-none"
                                    maxLength={200}
                                />
                                <p className="text-xs text-gray-500">
                                    {formData.bio.length}/200 characters
                                </p>
                            </div>

                            {/* Location Field */}
                            <div className="space-y-2">
                                <Label htmlFor="location" className="text-sm font-medium">
                                    Location
                                </Label>
                                <Input
                                    id="location"
                                    name="location"
                                    type="text"
                                    placeholder="e.g., San Francisco, CA"
                                    value={formData.location}
                                    onChange={handleInputChange}
                                    className="border-gray-300"
                                />
                            </div>

                            {/* Email Display (Read-only) */}
                            <div className="space-y-2 p-3 bg-gray-50 rounded-lg">
                                <Label className="text-sm font-medium text-gray-600">
                                    Email (Cannot be changed)
                                </Label>
                                <p className="text-gray-900 font-medium">{user?.email}</p>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex gap-4 pt-6 border-t">
                                <Button 
                                    type="button"
                                    variant="outline"
                                    onClick={() => router.back()}
                                    className="flex-1"
                                >
                                    Cancel
                                </Button>
                                <Button 
                                    type="submit"
                                    disabled={saving}
                                    className="flex-1 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-semibold"
                                >
                                    {saving ? "Saving..." : "Save Changes"}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
