"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Check, X } from "lucide-react";
import useSupabase from "../hooks/useSupabase";



export default function Requests({ onUpdate, refreshTrigger }) {
    const supabase = useSupabase();
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [requestorNames, setRequestorNames] = useState({});

    const fetchRequests = async () => {
        try {
            setLoading(true);
            const { data: { user } } = await supabase.auth.getUser();
            
            if (!user) {
                console.error("No user logged in");
                setLoading(false);
                return;
            }

            const { data, error } = await supabase
                .from("friends")
                .select("*")
                .eq("receiver_id", user.id)
                .eq("status", "pending");
            
            if (error) throw error;
            setRequests(data || []);

            if (data && data.length > 0) {
                fetchRequestorNames(data);
            }
        } catch (error) {
            console.error("Error fetching friend requests:", error.message || error);
        } finally {
            setLoading(false);
        }
    };

    const fetchRequestorNames = async (requestsList) => {
        const names = {};
        
        for (const request of requestsList) {
            try {
                const { data, error } = await supabase
                    .from("profiles")
                    .select("name")
                    .eq("id", request.requestor_id)
                    .single();
                
                if (error) throw error;
                names[request.requestor_id] = data?.name || 'Unknown User';
            } catch (error) {
                console.error(`Error fetching requestor name:`, error);
                names[request.requestor_id] = 'Unknown User';
            }
        }
        
        setRequestorNames(names);
    };

    const acceptRequest = async (requestId) => {
        try {
            const { error } = await supabase
                .from("friends")
                .update({ status: "accepted" })
                .eq("id", requestId);
            
            if (error) throw error;
            setRequests(requests.filter(req => req.id !== requestId));
            if (onUpdate) onUpdate();
        } catch (error) {
            console.error("Error accepting friend request:", error.message || error);
        }
    };

    const rejectRequest = async (requestId) => {
        try {
            const { error } = await supabase
                .from("friends")
                .update({ status: "rejected" })
                .eq("id", requestId);
            
            if (error) throw error;
            setRequests(requests.filter(req => req.id !== requestId));
            if (onUpdate) onUpdate();
        } catch (error) {
            console.error("Error rejecting friend request:", error.message);
        }
    };

    useEffect(() => {
        fetchRequests();
    }, [supabase, refreshTrigger]);

    if (loading) {
        return <p className="text-gray-500">Loading friend requests...</p>;
    }

    return (
        <div>
            {requests.length === 0 ? (
                <p className="text-gray-600">You have no pending friend requests.</p>
            ) : (
                <ul className="space-y-3">
                    {requests.map((req) => (
                        <li 
                            key={req.id} 
                            className="flex items-center justify-between p-3 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors border border-blue-200"
                        >
                            <div className="flex items-center gap-3 flex-1">
                                <Avatar className="w-10 h-10">
                                    <AvatarImage 
                                        src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${req.requestor_id}`} 
                                        alt="Requestor Avatar" 
                                    />
                                    <AvatarFallback className="bg-blue-500 text-white">
                                        {(requestorNames[req.requestor_id] || 'U')?.charAt(0).toUpperCase()}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="flex-1">
                                    <p className="font-semibold text-gray-900">
                                        {requestorNames[req.requestor_id] || 'Unknown User'}
                                    </p>
                                    <p className="text-xs text-gray-500">Wants to be friends</p>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <Button 
                                    variant="outline" 
                                    size="sm" 
                                    onClick={() => acceptRequest(req.id)}
                                    className="text-green-600 hover:text-green-700 hover:bg-green-50 border-green-200"
                                >
                                    <Check size={16} />
                                    Accept
                                </Button>
                                <Button 
                                    variant="outline" 
                                    size="sm" 
                                    onClick={() => rejectRequest(req.id)}
                                    className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                                >
                                    <X size={16} />
                                    Decline
                                </Button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}