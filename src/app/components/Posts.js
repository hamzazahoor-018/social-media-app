"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MessageCircle, MoreHorizontal, Trash2, Edit } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import useSupabase from "../hooks/useSupabase";
import { formatDate } from "../lib/dateUtils";
import CommentSection from "./CommentSection";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function Posts({ posts, user, setPosts }) {
    //handle page reloads
    const supabase = useSupabase();
    const [commentCounts, setCommentCounts] = useState({});
    const [openCommentSheet, setOpenCommentSheet] = useState(null);
    const [editingPost, setEditingPost] = useState(null);
    const [editTitle, setEditTitle] = useState("");
    const [editContent, setEditContent] = useState("");
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);



    const handleEditClick = (post) => {
        setEditingPost(post);
        setEditTitle(post.title);
        setEditContent(post.content);
        setIsEditDialogOpen(true);
    };

    const handleSaveEdit = async () => {
        if (!editingPost || !editTitle.trim() || !editContent.trim()) return;

        try {
            const { data, error } = await supabase
                .from("posts")
                .update({ title: editTitle, content: editContent })
                .eq("id", editingPost.id)
                .select();

            if (error) throw error;

            if (setPosts) {
                setPosts(posts.map(p => p.id === editingPost.id ? { ...p, title: editTitle, content: editContent } : p));
            }
            
            setIsEditDialogOpen(false);
            setEditingPost(null);
        } catch (error) {
            console.error("Error saving edit:", error.message || error);
            alert("Failed to save edit");
        }
    };

    const handleDeleteClick = async (postId) => {
        if (!confirm("Are you sure you want to delete this post?")) return;

        try {
            setIsDeleting(true);
            const { error } = await supabase
                .from("posts")
                .delete()
                .eq("id", postId);

            if (error) throw error;
            
            if (setPosts) {
                setPosts(posts.filter(p => p.id !== postId));
            }
        } catch (error) {
            console.error("Error deleting post:", error.message || error);
            alert("Failed to delete post");
        } finally {
            setIsDeleting(false);
        }
    };

    useEffect(() => {
        const fetchAllCommentCounts = async () => {
            const counts = {};
            
            for (const post of posts) {
                try {
                    //optimize this by fetching counts
                    const { count, error } = await supabase
                        .from("comments")
                        .select("*", { count: "exact", head: true })
                        .eq("post_id", post.id);
                    
                    if (error) throw error;
                    counts[post.id] = count || 0;
                } catch (error) {
                    console.error(`Error fetching comment count for post ${post.id}:`, error);
                    counts[post.id] = 0;
                }
            }
            
            setCommentCounts(counts);
        };

        if (posts.length > 0) {
            fetchAllCommentCounts();
        }
    }, [posts.length, posts.map(p => p.id).join(",")]);  // eslint-disable-next-line react-hooks/exhaustive-deps

    return (
        <div className="space-y-0 max-w-2xl">
            {posts.map((post) => (
                <div
                    key={post.id}
                    className="border-b border-gray-200 hover:bg-gray-50 transition-colors cursor-pointer"
                >
                    {/* Post Container */}
                    <div className="p-4 space-y-3 ">
                        {/* Header with avatar and author info */}
                        <div className="flex items-start justify-between">
                            <div className="flex gap-3 flex-1">
                                <Avatar className="w-12 h-12 cursor-pointer hover:opacity-80">
                                    <AvatarImage src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${post.user_id || 'default'}`} />
                                    <AvatarFallback className="bg-gradient-to-br from-indigo-500 to-blue-500 text-white font-semibold">
                                        {(post.authorname || 'U')?.charAt(0).toUpperCase()}
                                    </AvatarFallback>
                                </Avatar>
                                
                                <div className="flex-1">
                                    <div className="flex items-center gap-2">
                                        <p className="font-bold text-gray-900 hover:underline">
                                            {post.authorname || 'Anonymous'}
                                        </p>
                                        <p className="text-gray-500 text-sm">· {formatDate(post.created_at)}</p>
                                    </div>
                                </div>
                            </div>
                            {user?.id === post.user_id && (
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="text-gray-500 hover:text-indigo-500 hover:bg-indigo-50">
                                            <MoreHorizontal size={16} />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuItem
                                            onClick={() => handleEditClick(post)}
                                            className="flex items-center gap-2 cursor-pointer"
                                        >
                                            <Edit size={16} className="text-blue-600" />
                                            <span>Edit</span>
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            onClick={() => handleDeleteClick(post.id)}
                                            className="flex items-center gap-2 cursor-pointer text-red-600"
                                        >
                                            <Trash2 size={16} />
                                            <span>Delete</span>
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            )}
                        </div>

                        {/* Post Content */}
                        <div className="space-y-3">
                            <div>
                                <h2 className="text-xl font-bold text-gray-900 mb-1">
                                    {post.title}
                                </h2>
                                <p className="text-gray-700 text-base leading-normal whitespace-pre-wrap break-words">
                                    {post.content}
                                </p>
                            </div>
                        </div>

                        {/* Interaction Stats */}
                        <div className="text-xs text-gray-500 py-2 border-b border-gray-200">
                            <span className="hover:underline cursor-pointer">{post.likes_count || 0} Likes</span>
                            <span className="mx-2">·</span>
                            <span 
                                className="hover:underline cursor-pointer"
                                onClick={() => setOpenCommentSheet(post.id)}
                            >
                                {commentCounts[post.id] ?? 0} Comments
                            </span>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex justify-around text-gray-500 py-2 max-w-md">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setOpenCommentSheet(post.id)}
                                className="flex-1 flex justify-center gap-2 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-full"
                            >
                                <MessageCircle size={18} />
                                <span className="text-sm">{commentCounts[post.id] ?? 0}</span>
                            </Button>
                        </div>
                    </div>

                    {/* Comments Sheet Modal */}
                    <Sheet open={openCommentSheet === post.id} onOpenChange={(open) => !open && setOpenCommentSheet(null)}>
                        <SheetContent side="right" className="w-full sm:w-96 p-0">
                            <SheetHeader className="border-b p-4 sticky top-0 bg-white z-10">
                                <SheetTitle>Comments ({commentCounts[post.id] ?? 0})</SheetTitle>
                            </SheetHeader>
                            <CommentSection 
                                postId={post.id} 
                                user={user} 
                                onCommentAdded={() => setCommentCounts(prev => ({
                                    ...prev,
                                    [post.id]: (prev[post.id] || 0) + 1
                                }))}
                                onCommentDeleted={() => setCommentCounts(prev => ({
                                    ...prev,
                                    [post.id]: Math.max(0, (prev[post.id] || 0) - 1)
                                }))}
                            />
                        </SheetContent>
                    </Sheet>
                </div>
            ))}

            {/* Edit Post Dialog */}
            <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Edit Post</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Title</label>
                            <Input
                                value={editTitle}
                                onChange={(e) => setEditTitle(e.target.value)}
                                placeholder="Post title"
                                className="border-gray-300"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Content</label>
                            <Textarea
                                value={editContent}
                                onChange={(e) => setEditContent(e.target.value)}
                                placeholder="Post content"
                                className="border-gray-300 min-h-32 resize-none"
                            />
                        </div>
                    </div>
                    <DialogFooter className="gap-2">
                        <Button
                            variant="outline"
                            onClick={() => setIsEditDialogOpen(false)}
                            className="border-gray-300"
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleSaveEdit}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white"
                        >
                            Save Changes
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}