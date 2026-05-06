"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Check, X } from "lucide-react";
import useSupabase from "../hooks/useSupabase";

export default function Requests({ requests = [], onRequestAccepted, onRequestDeclined }) {
    const supabase = useSupabase();
    const [requestorNames, setRequestorNames] = useState({});
    const [currentUserId, setCurrentUserId] = useState(null);

    useEffect(() => {
        const getCurrentUser = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            setCurrentUserId(user?.id || null);
        };
        getCurrentUser();
    }, [supabase]);

    useEffect(() => {
        if (requests && requests.length > 0) {
            fetchRequestorNames(requests);
        }
    }, [requests]);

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

    const acceptRequest = async (requestId, requestorId) => {
        try {
            const { data, error } = await supabase
                .from("friends")
                .update({ status: "accepted" })
                .eq("id", requestId)
                .select()
                .single();
            
            if (error) throw error;
            if (onRequestAccepted) {
                onRequestAccepted(requestorId, data);
            }
        } catch (error) {
            console.error("Error accepting friend request:", error.message || error);
        }
    };

    const rejectRequest = async (requestId, requestorId) => {
        try {
            const { error } = await supabase
                .from("friends")
                .update({ status: "rejected" })
                .eq("id", requestId);
            
            if (error) throw error;
            if (onRequestDeclined) {
                onRequestDeclined(requestorId);
            }
        } catch (error) {
            console.error("Error rejecting friend request:", error.message);
        }
    };

    if (!requests || requests.length === 0) {
        return <p className="text-gray-600">You have no pending friend requests.</p>;
    }

    return (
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
                            onClick={() => acceptRequest(req.id, req.requestor_id)}
                            className="text-green-600 hover:text-green-700 hover:bg-green-50 border-green-200"
                        >
                            <Check size={16} />
                            Accept
                        </Button>
                        <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => rejectRequest(req.id, req.requestor_id)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                        >
                            <X size={16} />
                            Decline
                        </Button>
                    </div>
                </li>
            ))}
        </ul>
    );
}