import { useEffect, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageCircle } from "lucide-react";
import { formatDate } from "../lib/dateUtils";
import ReplySection from "./ReplySection";
import useSupabase from "../hooks/useSupabase";

//move api calls 

export default function CommentSection({ postId, user, onCommentAdded, onCommentDeleted }) {
    const supabase = useSupabase();
    const [comments, setComments] = useState([]);
    const [newComment, setNewComment] = useState("");
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [Isreply, setIsreply] = useState(false);
    const [openReplyForComment, setOpenReplyForComment] = useState(null);

    const fetchComments = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from("comments")
                .select("*")
                .eq("post_id", postId)
                .is("parent_id", null)
                .order("created_at", { ascending: false });
            
            if (error) throw error;
            setComments(data || []);
        } catch (error) {
            console.error("Error fetching comments:", error);
        } finally {
            setLoading(false);
        }
    };

    const addComment = async (e) => {
        e.preventDefault();
        if (!newComment.trim()) return;

        setSubmitting(true);
        try {
            // Get user's profile name
            const { data: profile } = await supabase
                .from("profiles")
                .select("name")
                .eq("id", user.id)
                .single();
            
            const { data, error } = await supabase
                .from("comments")
                .insert({ 
                    post_id: postId, 
                    user_id: user.id,
                    authorname: profile?.name || 'Anonymous',
                    content: newComment,
                    parent_id: null 
                })
                .select();
            
            if (error) throw error;
            
            setComments([data[0], ...comments]);
            setNewComment("");
            
            if (onCommentAdded) {
                onCommentAdded();
            }
        } catch (error) {
            console.error("Error adding comment:", error);
        } finally {
            setSubmitting(false);
        }
    };

    const deleteComment = async (commentId) => {
        if (!confirm("Are you sure you want to delete this comment?")) return;
        
        try {
            const { error } = await supabase
                .from("comments")
                .delete()
                .eq("id", commentId)
                .eq("user_id", user.id);
            if (error) throw error;
            setComments(comments.filter(c => c.id !== commentId));
            
            // Notify parent that a comment was deleted
            if (onCommentDeleted) {
                onCommentDeleted();
            }
        } catch (error) {
            console.error("Error deleting comment:", error);
            alert("Failed to delete comment");
        }
    };

    const editComment = async (commentId, newContent) => {
        try {
            const { data, error } = await supabase
                .from("comments")
                .update({ content: newContent })
                .eq("id", commentId)
                .eq("user_id", user.id)
                .select();
            if (error) throw error;
            setComments(comments.map(c => c.id === commentId ? data[0] : c));
        } catch (error) {
            console.error("Error editing comment:", error);
            alert("Failed to edit comment");
        }
    };


    useEffect(() => {
        fetchComments();
    }, [postId, supabase]);

    return (
        <div className="flex flex-col h-full">
            {/* Comments List with Scroll */}
            <ScrollArea className="flex-1 p-4">
                {loading ? (
                    <div className="flex items-center justify-center py-8">
                        <p className="text-gray-500">Loading comments...</p>
                    </div>
                ) : comments.length === 0 ? (
                    <div className="flex items-center justify-center py-8">
                        <p className="text-gray-500 text-center">No comments yet. Be the first to comment!</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {comments.map((comment) => (
                            <div key={comment.id} className="pb-4 border-b border-gray-100 hover:bg-gray-50 rounded p-3 transition-colors">
                                <div className="flex gap-3">
                                    <Avatar className="w-8 h-8 flex-shrink-0">
                                        <AvatarImage src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${comment.user_id || 'default'}`} />
                                        <AvatarFallback className="bg-indigo-500 text-white text-xs">
                                            {(comment.authorname || 'U')?.charAt(0).toUpperCase()}
                                        </AvatarFallback>
                                    </Avatar>
                                    
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-1">
                                            <p className="font-semibold text-sm text-gray-900">
                                                {comment.authorname || 'Anonymous'}
                                            </p>
                                            <p className="text-xs text-gray-500">· {formatDate(comment.created_at)}</p>
                                        </div>
                                        <p className="text-sm text-gray-700 mt-1 break-words">
                                            {comment.content}
                                        </p>
                                        <div className="flex gap-4 mt-2 text-xs text-gray-500">
                                            <button 
                                                onClick={() => {
                                                    setIsreply(!Isreply)
                                                    setOpenReplyForComment(comment.id);
                                                }
                                                }
                                                className="hover:text-indigo-600 hover:bg-indigo-50 px-2 py-1 rounded flex items-center gap-1"
                                            >
                                                <MessageCircle size={14} />
                                                <span>Reply</span>
                                            </button>
                                            
                                        </div>
                                    </div>
                                    
                                </div>
                                { openReplyForComment === comment.id && Isreply && <ReplySection postId={postId} commentId={comment.id} user={user} onCommentAdded={onCommentAdded} />}

                            </div>
                        ))}
                    </div>
                )}
            </ScrollArea>

            {/* Comment Input */}
            <div className="border-t p-4 bg-white sticky bottom-0">
                <form onSubmit={addComment} className="flex gap-2">
                    <Avatar className="w-8 h-8 flex-shrink-0">
                        <AvatarImage src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.id || 'default'}`} />
                        <AvatarFallback className="bg-indigo-500 text-white text-xs">
                            {user?.email?.charAt(0).toUpperCase() || 'U'}
                        </AvatarFallback>
                    </Avatar>
                    
                    <div className="flex-1 flex gap-2">
                        <Input
                            type="text"
                            placeholder="Write a comment..."
                            value={newComment}
                            onChange={(e) => setNewComment(e.target.value)}
                            disabled={submitting}
                            className="text-sm border-gray-200 focus:border-indigo-500"
                        />
                        <Button
                            type="submit"
                            disabled={submitting || !newComment.trim()}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 rounded-full"
                            size="sm"
                        >
                            {submitting ? 'Posting...' : 'Post'}
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
}
          