"use client";

import { useEffect, useState } from "react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Users, Trash2 } from "lucide-react";
import useSupabase from "../hooks/useSupabase";

export default function FriendList({ refreshTrigger, onUpdate }) {
    const [friends, setFriends] = useState([]);
    const [friendNames, setFriendNames] = useState({});
    const [loading, setLoading] = useState(true);
    const [currentUserId, setCurrentUserId] = useState(null);
    const supabase = useSupabase();

    const fetchFriends = async () => {
        try {
            setLoading(true);
            const { data: { user } } = await supabase.auth.getUser();
            
            if (!user) {
                console.error("No user logged in");
                setLoading(false);
                return;
            }

            setCurrentUserId(user.id);

            const { data, error } = await supabase
                .from("friends")
                .select("*")
                .or(`requestor_id.eq.${user.id},receiver_id.eq.${user.id}`)
                .eq("status", "accepted");
            
            if (error) {
                console.error("Error fetching friends:", error);
                throw error;
            }

            setFriends(data || []);

            // Fetch friend names
            if (data && data.length > 0) {
                fetchFriendNames(data, user.id);
            }
        } catch (error) {
            console.error("Error fetching friends:", error);
        } finally {
            setLoading(false);
        }
    };

    const fetchFriendNames = async (friendsList, currentUserId) => {
        const names = {};
        
        for (const friend of friendsList) {
            const friendId = friend.requestor_id === currentUserId ? friend.receiver_id : friend.requestor_id;
            
            try {
                const { data, error } = await supabase
                    .from("profiles")
                    .select("name")
                    .eq("id", friendId)
                    .single();
                
                if (error) throw error;
                names[friendId] = data?.name || 'Unknown User';
            } catch (error) {
                console.error(`Error fetching friend name:`, error);
                names[friendId] = 'Unknown User';
            }
        }
        
        setFriendNames(names);
    };

    const removeFriend = async (friendshipId) => {
        if (!confirm("Are you sure you want to remove this friend?")) return;

        try {
            const { error } = await supabase
                .from("friends")
                .delete()
                .eq("id", friendshipId);

            if (error) throw error;
            setFriends(friends.filter(f => f.id !== friendshipId));
            if (onUpdate) onUpdate();
        } catch (error) {
            console.error("Error removing friend:", error);
            alert("Failed to remove friend");
        }
    };

    useEffect(() => {
        fetchFriends();
    }, [supabase, refreshTrigger]);

    if (loading) {
        return <p className="text-gray-500">Loading friends...</p>;
    }

    return (
        <div>
            {friends.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-gray-500">
                    <Users size={32} className="mb-2 opacity-50" />
                    <p>You have no friends yet.</p>
                </div>
            ) : (
                <ul className="space-y-3">
                    {friends.map((friend) => {
                        const friendId = friend.requestor_id === currentUserId ? friend.receiver_id : friend.requestor_id;
                        return (
                            <li 
                                key={friend.id} 
                                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors border border-gray-200"
                            >
                                <div className="flex items-center gap-3 flex-1">
                                    <Avatar className="w-10 h-10">
                                        <AvatarImage 
                                            src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${friendId}`} 
                                            alt="Friend Avatar" 
                                        />
                                        <AvatarFallback className="bg-indigo-500 text-white font-semibold">
                                            {(friendNames[friendId] || 'U')?.charAt(0).toUpperCase()}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1">
                                        <p className="font-semibold text-gray-900">
                                            {friendNames[friendId] || 'Unknown User'}
                                        </p>
                                        <p className="text-xs text-gray-500">Friend</p>
                                    </div>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => removeFriend(friend.id)}
                                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                >
                                    <Trash2 size={16} />
                                    Remove
                                </Button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}