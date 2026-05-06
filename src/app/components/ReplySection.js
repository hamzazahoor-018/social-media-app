import { useState, useEffect } from "react";
import axios from 'axios';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate } from "../lib/dateUtils";

export default function ReplySection({ commentId, postId, user, onCommentAdded }) {
    const [content, setContent] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [replies, setReplies] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchReplies = async () => {
        try {
            if (!postId || !commentId) {
                console.error('fetchReplies: missing postId or commentId', { postId, commentId })
                setReplies([])
                setLoading(false)
                return
            }
            setLoading(true);
            const { data } = await axios.get(`/api/posts/${postId}/comments/${commentId}/replies`);
            setReplies(data.replies || []);
        } catch (error) {
            console.error("Error fetching replies:", error?.response?.data || error.message || error);
        } finally {
            setLoading(false);
        }
    };



    const addReply = async (e) => {
        e.preventDefault();
        if (!content.trim() || !user) return;
        
        setSubmitting(true);
        try {
            if (!postId || !commentId) throw new Error('Missing postId or commentId')
            const { data } = await axios.post(`/api/posts/${postId}/comments/${commentId}/replies`, {
                content,
            });

            const created = data.reply;
            setReplies([...replies, created]);
            setContent("");

            if (onCommentAdded) {
                onCommentAdded();
            }
        } catch (error) {
            console.error("Error adding reply:", error?.response?.data || error.message || error);
            alert("Failed to add reply");
        } finally {
            setSubmitting(false);
        }
    };

    useEffect(() => {
        fetchReplies();
    }, [commentId, postId]);

    return (
        <div className="ml-10 mt-3 space-y-3 border-l-2 border-gray-200 pl-4">
            {/* Replies List */}
            {loading ? (
                <div className="py-4">
                    <p className="text-sm text-gray-500">Loading replies...</p>
                </div>
            ) : replies.length === 0 ? (
                <p className="text-xs text-gray-400 italic">No replies yet</p>
            ) : (
                <div className="space-y-3 mb-4">
                    {replies.map((reply) => (
                        <div key={reply.id} className="flex gap-2 pb-3 hover:bg-gray-50 rounded p-2 transition-colors">
                            <Avatar className="w-8 h-8 flex-shrink-0">
                                <AvatarImage src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${reply.user_id || 'default'}`} />
                                <AvatarFallback className="bg-blue-500 text-white text-xs font-semibold">
                                    {(reply.authorname || 'U')?.charAt(0).toUpperCase()}
                                </AvatarFallback>
                            </Avatar>
                            
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-1">
                                    <p className="font-semibold text-sm text-gray-900">
                                        {reply.authorname || 'Anonymous'}
                                    </p>
                                    <p className="text-xs text-gray-500">
                                        · {formatDate(reply.created_at)}
                                    </p>
                                </div>
                                <p className="text-sm text-gray-700 mt-1 break-words">
                                    {reply.content}
                                </p>
                                <div className="flex gap-4 mt-2 text-xs text-gray-500">
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Reply Form */}
            <form onSubmit={addReply} className="flex gap-2 items-end pt-2">
                <Avatar className="w-8 h-8 flex-shrink-0">
                    <AvatarImage src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.id || 'default'}`} />
                    <AvatarFallback className="bg-indigo-500 text-white text-xs font-semibold">
                        {user?.email?.charAt(0).toUpperCase() || 'U'}
                    </AvatarFallback>
                </Avatar>
                
                <div className="flex-1 flex gap-2">
                    <Input
                        type="text"
                        placeholder="Write a reply..."
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        disabled={submitting}
                        className="text-sm border-gray-200 focus:border-indigo-500"
                    />
                    <Button
                        type="submit"
                        disabled={submitting || !content.trim()}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 rounded-full"
                        size="sm"
                    >
                        {submitting ? 'Posting...' : 'Reply'}
                    </Button>
                </div>
            </form>
        </div>
    );
}

