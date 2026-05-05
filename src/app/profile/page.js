"use client";

import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Mail, MapPin, Calendar, Edit2, MessageSquare, Users, FileText } from "lucide-react";

export default function Profile() {
    const [supabase] = useState(() => createClient());
    const router = useRouter();
    const [user, setUser] = useState(null);
    const [profile, setProfile] = useState(null);
    const [posts, setPosts] = useState([]);
    const [stats, setStats] = useState({
        postsCount: 0,
        friendsCount: 0,
        commentsCount: 0
    });
    const [loading, setLoading] = useState(true);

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

            // Fetch user profile
            const { data: profileData, error: profileError } = await supabase
                .from("profiles")
                .select("*")
                .eq("id", authUser.id)
                .single();

            if (profileError && profileError.code !== 'PGRST116') throw profileError;
            setProfile(profileData || { id: authUser.id, name: authUser.email, email: authUser.email });

            // Fetch user posts
            const { data: postsData, error: postsError } = await supabase
                .from("posts")
                .select("*")
                .eq("user_id", authUser.id)
                .order("created_at", { ascending: false });

            if (postsError) throw postsError;
            setPosts(postsData || []);

            // Fetch stats
            const { count: friendsCount } = await supabase
                .from("friends")
                .select("*", { count: "exact", head: true })
                .or(`requestor_id.eq.${authUser.id},receiver_id.eq.${authUser.id}`)
                .eq("status", "accepted");

            const { count: commentsCount } = await supabase
                .from("comments")
                .select("*", { count: "exact", head: true })
                .eq("user_id", authUser.id);

            setStats({
                postsCount: postsData?.length || 0,
                friendsCount: friendsCount || 0,
                commentsCount: commentsCount || 0
            });
        } catch (error) {
            console.error("Error fetching profile:", error);
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffInSeconds = Math.floor((now - date) / 1000);
        
        if (diffInSeconds < 60) return "just now";
        if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
        if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
        if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
        
        return date.toLocaleDateString();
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
        <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100">
            <div className="max-w-4xl mx-auto p-4 space-y-6">
                {/* Profile Header Card */}
                <Card className="shadow-lg border-0 overflow-hidden">
                    {/* Cover Background */}
                    <div className="h-32 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500"></div>

                    <CardContent className="pt-0">
                        <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-end -mt-16 mb-6">
                            {/* Avatar */}
                            <Avatar className="w-32 h-32 border-4 border-white shadow-lg">
                                <AvatarImage 
                                    src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.id || 'user'}`}
                                    alt="Profile Avatar"
                                />
                                <AvatarFallback className="bg-gradient-to-br from-indigo-500 to-purple-500 text-white text-2xl font-bold">
                                    {(profile?.name || user?.email || 'U')?.charAt(0).toUpperCase()}
                                </AvatarFallback>
                            </Avatar>

                            {/* Profile Info */}
                            <div className="flex-1">
                                <h1 className="text-3xl font-bold text-gray-900">
                                    {profile?.name || user?.email}
                                </h1>
                                <div className="flex items-center gap-2 text-gray-600 mt-2">
                                    <Mail size={18} />
                                    <span>{user?.email}</span>
                                </div>
                                <div className="flex items-center gap-2 text-gray-500 text-sm mt-3">
                                    <Calendar size={16} />
                                    <span>Joined {new Date(user?.created_at).toLocaleDateString()}</span>
                                </div>
                            </div>

                            {/* Edit Button */}
                            <Button 
                                onClick={() => router.push("/profile/edit")}
                                className="bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-semibold flex items-center gap-2"
                            >
                                <Edit2 size={18} />
                                Edit Profile
                            </Button>
                        </div>

                        {/* Stats Section */}
                        <Separator className="mb-6" />
                        <div className="grid grid-cols-3 gap-4">
                            <div className="text-center p-4 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors">
                                <div className="flex items-center justify-center gap-2 mb-2">
                                    <FileText size={20} className="text-indigo-600" />
                                </div>
                                <p className="text-2xl font-bold text-gray-900">{stats.postsCount}</p>
                                <p className="text-sm text-gray-600">Posts</p>
                            </div>
                            <div className="text-center p-4 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors">
                                <div className="flex items-center justify-center gap-2 mb-2">
                                    <Users size={20} className="text-purple-600" />
                                </div>
                                <p className="text-2xl font-bold text-gray-900">{stats.friendsCount}</p>
                                <p className="text-sm text-gray-600">Friends</p>
                            </div>
                            <div className="text-center p-4 bg-pink-50 rounded-lg hover:bg-pink-100 transition-colors">
                                <div className="flex items-center justify-center gap-2 mb-2">
                                    <MessageSquare size={20} className="text-pink-600" />
                                </div>
                                <p className="text-2xl font-bold text-gray-900">{stats.commentsCount}</p>
                                <p className="text-sm text-gray-600">Comments</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Posts Section */}
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">My Posts</h2>
                    {posts.length === 0 ? (
                        <Card className="shadow-md border-dashed">
                            <CardContent className="pt-8 pb-8 text-center">
                                <FileText size={40} className="mx-auto text-gray-400 mb-3" />
                                <p className="text-gray-500 text-lg">No posts yet. Share your thoughts!</p>
                                <Button 
                                    onClick={() => router.push("/feed")}
                                    className="mt-4 bg-gradient-to-r from-indigo-600 to-blue-600"
                                >
                                    Go to Feed
                                </Button>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="space-y-4">
                            {posts.map((post) => (
                                <Card key={post.id} className="shadow-md border hover:shadow-lg transition-shadow">
                                    <CardContent className="pt-6">
                                        <div className="space-y-3">
                                            <div>
                                                <h3 className="text-xl font-bold text-gray-900 mb-2">
                                                    {post.title}
                                                </h3>
                                                <p className="text-gray-700 text-base leading-normal whitespace-pre-wrap break-words line-clamp-3">
                                                    {post.content}
                                                </p>
                                            </div>
                                            <div className="flex items-center justify-between pt-3 border-t">
                                                <span className="text-sm text-gray-500">
                                                    {formatDate(post.created_at)}
                                                </span>
                                                <Button 
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => router.push(`/post/${post.id}`)}
                                                    className="text-indigo-600 hover:bg-indigo-50"
                                                >
                                                    View Post
                                                </Button>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}