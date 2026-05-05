"use client";

import { useState , useEffect} from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import Posts from "@/app/components/Posts";
import useSupabase from "@/app/hooks/useSupabase";

export default function Feed() {
    const supabase = useSupabase();
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [creating, setCreating] = useState(false);
    const [post, setPost] = useState({
        title: "",
        content: "",
    });

    const [user, setUser] = useState(null);

    useEffect(() => {
        const fetchUserAndPosts = async () => {
            try {
                const { data: { user } } = await supabase.auth.getUser();
                setUser(user);
                if (user) {
                    await fetchPosts();
                }
            } catch (error) {
                console.error("Error checking user:", error);
            }
        };
        fetchUserAndPosts();
    }, [supabase]);


    const createPost = async () => {
        if (!post.title.trim() || !post.content.trim()) {
            alert("Please fill in both title and content");
            return;
        }

        setCreating(true);
        try {
            // Get user's profile name
            const { data: profile } = await supabase
                .from("profiles")
                .select("name")
                .eq("id", user.id)
                .single();
            
            const { data, error } = await supabase
                .from("posts")
                .insert({ user_id: user.id, authorname: profile?.name || 'Anonymous', title: post.title, content: post.content })
                .select();
            
            if (error) throw error;
            
            setPost({ title: "", content: "" }); 
            setPosts([data[0], ...posts]);
        } catch (error) {
            console.error("Error creating post:", error);
            alert("Failed to create post");
        } finally {
            setCreating(false);
        }
    };

    const fetchPosts = async () => {
        try {
            const { data, error } = await supabase
                .from("posts")
                .select("*")
                .order("created_at", { ascending: false });
            
            if (error) throw error;
            setPosts(data || []);
        } catch (error) {
            console.error("Error fetching posts:", error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100">
            <div className="max-w-2xl mx-auto p-4 space-y-6">
                {/* Create Post Section */}
                <Card className="shadow-lg border-0">
                    <CardHeader className="bg-gradient-to-r from-indigo-50 to-blue-50 border-b">
                        <h2 className="text-2xl font-bold text-gray-800">Share Your Thoughts</h2>
                    </CardHeader>
                    <CardContent className="pt-6 space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="title" className="text-sm font-medium">
                                Post Title
                            </Label>
                            <Input
                                id="title"
                                type="text"
                                placeholder="What's on your mind?"
                                value={post.title}
                                onChange={(e) => setPost({ ...post, title: e.target.value })}
                                className="border-gray-300"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="content" className="text-sm font-medium">
                                Post Content
                            </Label>
                            <Textarea
                                id="content"
                                placeholder="Share your thoughts, ideas, or anything you'd like to discuss..."
                                value={post.content}
                                onChange={(e) => setPost({ ...post, content: e.target.value })}
                                className="border-gray-300 min-h-32 resize-none"
                            />
                        </div>
                        <Button
                            onClick={createPost}
                            disabled={creating}
                            className="w-full bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-semibold"
                        >
                            {creating ? "Publishing..." : "Publish Post"}
                        </Button>
                    </CardContent>
                </Card>

                <Separator className="my-6" />

                {/* Posts Feed Section */}
                <div className="space-y-2 mb-6">
                    <h2 className="text-2xl font-bold text-gray-800">Feed</h2>
                    <p className="text-sm text-gray-600">See what everyone is sharing</p>
                </div>

                {loading ? (
                    <div className="space-y-4">
                        {[...Array(3)].map((_, i) => (
                            //look into the use of this
                            <Card key={i} className="shadow-md">
                                <CardContent className="pt-6">
                                    <div className="space-y-4">
                                        <div className="h-6 bg-gray-200 rounded w-3/4 animate-pulse"></div>
                                        <div className="h-4 bg-gray-200 rounded w-full animate-pulse"></div>
                                        <div className="h-4 bg-gray-200 rounded w-5/6 animate-pulse"></div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                ) : posts.length > 0 ? (
                    <Posts posts={posts} user={user} setPosts={setPosts} />
                ) : (
                    <Card className="shadow-md border-dashed">
                        <CardContent className="pt-8 pb-8 text-center">
                            <p className="text-gray-500 text-lg">No posts yet. Be the first to share!</p>
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
}
