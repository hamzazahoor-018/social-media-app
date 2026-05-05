"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { X } from "lucide-react";
import useSupabase from "../hooks/useSupabase";

export default function SentRequests({ onUpdate, refreshTrigger }) {
    const supabase = useSupabase();
    const [sentRequests, setSentRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [receiverNames, setReceiverNames] = useState({});

    const fetchSentRequests = async () => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            
            if (!user) {
                console.error("No user logged in");
                setLoading(false);
                return;
            }

            const { data, error } = await supabase
                .from("friends")
                .select("*")
                .eq("requestor_id", user.id)
                .eq("status", "pending");
            
            if (error) throw error;
            setSentRequests(data || []);

           if (data && data.length > 0) {
                fetchReceiverNames(data.map(req => req.receiver_id));
            }
        } catch (error) {
            console.error("Error fetching sent friend requests:", error);
        } finally {
            setLoading(false);
        }
    };

    const fetchReceiverNames = async (receiverIds) => {
        const names = {};
        
        for (const receiverId of receiverIds) {
            try {
                const { data, error } = await supabase
                    .from("profiles")
                    .select("name")
                    .eq("id", receiverId)
                    .single();
                
                if (error) throw error;
                names[receiverId] = data?.name || 'Unknown User';
            } catch (error) {
                console.error(`Error fetching receiver name:`, error);
                names[receiverId] = 'Unknown User';
            }
        }
        
        setReceiverNames(names);
    };

    const cancelRequest = async (requestId) => {
        try {
            const { error } = await supabase
                .from("friends")
                .delete()
                .eq("id", requestId);
            
            if (error) throw error;
            setSentRequests(sentRequests.filter(req => req.id !== requestId));
            if (onUpdate) onUpdate();
        } catch (error) {
            console.error("Error cancelling friend request:", error);
        }
    };

    useEffect(() => {
        fetchSentRequests();
    }, [supabase, refreshTrigger]);

    if (loading) {
        return <p className="text-gray-500">Loading sent requests...</p>;
    }

    return (
        <div>
            {sentRequests.length === 0 ? (
                <p className="text-gray-600">You have no pending friend requests.</p>
            ) : (
                <ul className="space-y-3">
                    {sentRequests.map((request) => (
                        <li 
                            key={request.id} 
                            className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors border border-gray-200"
                        >
                            <div className="flex items-center gap-3 flex-1">
                                <Avatar className="w-10 h-10">
                                    <AvatarImage 
                                        src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${request.receiver_id}`} 
                                        alt="Receiver Avatar" 
                                    />
                                    <AvatarFallback className="bg-indigo-500 text-white">
                                        {(receiverNames[request.receiver_id] || 'U')?.charAt(0).toUpperCase()}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="flex-1">
                                    <p className="font-semibold text-gray-900">
                                        {receiverNames[request.receiver_id] || 'Unknown User'}
                                    </p>
                                    <p className="text-xs text-gray-500">Pending</p>
                                </div>
                            </div>
                            <Button 
                                variant="ghost" 
                                size="sm" 
                                onClick={() => cancelRequest(request.id)}
                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                                <X size={16} />
                                Cancel
                            </Button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}