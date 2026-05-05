"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Search, UserPlus, CheckCircle2, Clock, UserCheck } from "lucide-react";
import useSupabase from "../hooks/useSupabase";

export default function SearchUsers() {

    const supabase = useSupabase();
    const [currentUser, setCurrentUser] = useState(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState([]);
    const [searching, setSearching] = useState(false);
    const [loading, setLoading] = useState(true);
    const [requestStatus, setRequestStatus] = useState({});
    const [message, setMessage] = useState({ type: "", text: "" });


    useEffect(() => {
        getCurrentUser();
    }, [supabase]);

    const getCurrentUser = async () => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            setCurrentUser(user);
            setLoading(false);
        } catch (error) {
            console.error("Error fetching current user:", error);
            setLoading(false);
        }
    };

    const checkRequestStatus = async (targetUserId, users) => {
        if (!currentUser) return {};

        const statuses = {};
        
        for (const user of users) {
            try {
                // Check if already friends
                const { data: friendData } = await supabase
                    .from("friends")
                    .select("*")
                    .or(`and(requestor_id.eq.${currentUser.id},receiver_id.eq.${user.id}),and(requestor_id.eq.${user.id},receiver_id.eq.${currentUser.id})`)
                    .eq("status", "accepted");

                if (friendData && friendData.length > 0) {
                    statuses[user.id] = { status: "friends", text: "Already Friends" };
                    continue;
                }

                // Check if pending request sent by current user
                const { data: sentData } = await supabase
                    .from("friends")
                    .select("*")
                    .eq("requestor_id", currentUser.id)
                    .eq("receiver_id", user.id)
                    .eq("status", "pending");

                if (sentData && sentData.length > 0) {
                    statuses[user.id] = { status: "pending", text: "Request Pending" };
                    continue;
                }

                // Check if pending request received from user
                const { data: receivedData } = await supabase
                    .from("friends")
                    .select("*")
                    .eq("requestor_id", user.id)
                    .eq("receiver_id", currentUser.id)
                    .eq("status", "pending");

                if (receivedData && receivedData.length > 0) {
                    statuses[user.id] = { status: "received", text: "Pending Response" };
                    continue;
                }

                statuses[user.id] = { status: "none", text: "Add Friend" };
            } catch (error) {
                console.error("Error checking status for user:", error);
                statuses[user.id] = { status: "none", text: "Add Friend" };
            }
        }
        
        return statuses;
    };

    const handleSearch = async (e) => {
        const query = e.target.value;
        setSearchQuery(query);

        if (!query.trim()) {
            setSearchResults([]);
            setRequestStatus({});
            return;
        }

        try {
            setSearching(true);
            const { data, error } = await supabase
                .from("profiles")
                .select("id, name, email")
                .or(`name.ilike.%${query}%,email.ilike.%${query}%`)
                .neq("id", currentUser.id)
                .limit(10);

            if (error) throw error;

            setSearchResults(data || []);
            
            if (data && data.length > 0) {
                const statuses = await checkRequestStatus(currentUser.id, data);
                setRequestStatus(statuses);
            }
        } catch (error) {
            console.error("Error searching users:", error);
            setMessage({ type: "error", text: "Search failed. Try again." });
        } finally {
            setSearching(false);
        }
    };

    const sendFriendRequest = async (targetUserId) => {
        if (!currentUser) return;

        try {
            const { error } = await supabase
                .from("friends")
                .insert({
                    requestor_id: currentUser.id,
                    receiver_id: targetUserId,
                    status: "pending"
                });

            if (error) throw error;

            setRequestStatus(prev => ({
                ...prev,
                [targetUserId]: { status: "pending", text: "Request Pending" }
            }));
            setMessage({ type: "success", text: "Friend request sent!" });
        } catch (error) {
            console.error("Error sending friend request:", error);
            setMessage({ type: "error", text: "Failed to send request" });
        }
    };

    if (loading) {
        return (
            <div className="text-center py-8">
                <div className="animate-spin w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full mx-auto mb-4"></div>
                <p className="text-gray-600">Loading...</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Search Bar */}
            <Card className="shadow-md border-0">
                <CardHeader className="bg-gradient-to-r from-indigo-50 to-blue-50 border-b">
                    <CardTitle className="text-xl">Find Friends</CardTitle>
                </CardHeader>
                <CardContent className="pt-6">
                    <div className="relative">
                        <Search className="absolute left-3 top-3 text-gray-400" size={20} />
                        <Input
                            type="text"
                            placeholder="Search by name or email..."
                            value={searchQuery}
                            onChange={handleSearch}
                            className="pl-10 border-gray-300 focus:border-indigo-500"
                        />
                    </div>
                    {searching && (
                        <p className="text-sm text-gray-500 mt-2">Searching...</p>
                    )}
                </CardContent>
            </Card>

            {/* Messages */}
            {message.text && (
                <Alert className={message.type === "success" ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"}>
                    <AlertDescription className={message.type === "success" ? "text-green-600" : "text-red-600"}>
                        {message.text}
                    </AlertDescription>
                </Alert>
            )}

            {/* Search Results */}
            {searchResults.length > 0 && (
                <div className="space-y-3">
                    <h3 className="text-lg font-semibold text-gray-900">Results</h3>
                    {searchResults.map((user) => {
                        const status = requestStatus[user.id];
                        return (
                            <div
                                key={user.id}
                                className="flex items-center justify-between p-4 bg-white rounded-lg border border-gray-200 hover:border-indigo-300 transition-colors"
                            >
                                <div className="flex items-center gap-4 flex-1">
                                    <Avatar className="w-12 h-12">
                                        <AvatarImage
                                            src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user.id}`}
                                            alt={user.name}
                                        />
                                        <AvatarFallback className="bg-indigo-500 text-white font-semibold">
                                            {(user.name || 'U')?.charAt(0).toUpperCase()}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1">
                                        <p className="font-semibold text-gray-900">{user.name || 'Anonymous'}</p>
                                        <p className="text-sm text-gray-500">{user.email}</p>
                                    </div>
                                </div>

                                <Button
                                    onClick={() => sendFriendRequest(user.id)}
                                    disabled={status?.status !== "none"}
                                    className={`flex items-center gap-2 ${
                                        status?.status === "friends"
                                            ? "bg-green-100 text-green-700 hover:bg-green-100 cursor-default"
                                            : status?.status === "pending"
                                            ? "bg-yellow-100 text-yellow-700 hover:bg-yellow-100 cursor-default"
                                            : status?.status === "received"
                                            ? "bg-blue-100 text-blue-700 hover:bg-blue-100 cursor-default"
                                            : "bg-indigo-600 hover:bg-indigo-700 text-white"
                                    }`}
                                >
                                    {status?.status === "friends" && (
                                        <>
                                            <UserCheck size={18} />
                                            Friends
                                        </>
                                    )}
                                    {status?.status === "pending" && (
                                        <>
                                            <Clock size={18} />
                                            Pending
                                        </>
                                    )}
                                    {status?.status === "received" && (
                                        <>
                                            <CheckCircle2 size={18} />
                                            Pending
                                        </>
                                    )}
                                    {status?.status === "none" && (
                                        <>
                                            <UserPlus size={18} />
                                            Add Friend
                                        </>
                                    )}
                                </Button>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Empty State */}
            {searchQuery && searchResults.length === 0 && !searching && (
                <Card className="shadow-md border-dashed">
                    <CardContent className="pt-8 pb-8 text-center">
                        <Search size={40} className="mx-auto text-gray-400 mb-3" />
                        <p className="text-gray-500 text-lg">No users found</p>
                        <p className="text-gray-400 text-sm mt-1">Try searching with a different name or email</p>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
