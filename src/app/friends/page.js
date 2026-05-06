"use client";

import { useEffect, useState } from "react";
import useSupabase from "../hooks/useSupabase";
import FriendList from "../components/FriendList";
import Requests from "../components/Requests";
import SentRequests from "../components/SentRequests";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Users, Send, Inbox, Search as SearchIcon, UserPlus, Clock, UserCheck } from "lucide-react";

function Friends() {
    const supabase = useSupabase();
    const [currentUser, setCurrentUser] = useState(null);
    const [allUsers, setAllUsers] = useState([]);
    const [filteredUsers, setFilteredUsers] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [loading, setLoading] = useState(true);
    const [requestStatus, setRequestStatus] = useState({});
    
    // Callbacks to update child components' state directly
    const [sentRequests, setSentRequests] = useState([]);
    const [incomingRequests, setIncomingRequests] = useState([]);
    const [friends, setFriends] = useState([]);

    useEffect(() => {
        fetchCurrentUserAndAllUsers();
    }, [supabase]);

    const fetchCurrentUserAndAllUsers = async () => {
        try {
            setLoading(true);
      
            // Fetch authenticated user
            const { data: { user: authUser }, error: authError } = await supabase.auth.getUser();
            if (authError || !authUser) throw authError || new Error("Not authenticated");
            
            setCurrentUser(authUser);

            const { data: users, error } = await supabase
                .from("profiles")
                .select("id, name, email")
                .neq("id", authUser.id);

            if (error) throw error;
            setAllUsers(users || []);
            setFilteredUsers(users || []);

            if (users && users.length > 0) {
                // Fetch all friendships for current user in one query
                const { data: allFriendships } = await supabase
                    .from("friends")
                    .select("*")
                    .or(`requestor_id.eq.${authUser.id},receiver_id.eq.${authUser.id}`);

                // Build status map from friendships
                const statuses = {};
                const incoming = [];
                const sent = [];
                const accepted = [];

                for (const targetUser of users) {
                    const friendship = allFriendships?.find(
                        f => (f.requestor_id === targetUser.id || f.receiver_id === targetUser.id)
                    );

                    if (!friendship) {
                        statuses[targetUser.id] = { status: "none", text: "Add Friend" };
                    } else if (friendship.status === "accepted") {
                        statuses[targetUser.id] = { status: "friends", text: "Friends" };
                        accepted.push(friendship);
                    } else if (friendship.requestor_id === authUser.id) {
                        statuses[targetUser.id] = { status: "pending", text: "Pending" };
                        sent.push(friendship);
                    } else {
                        statuses[targetUser.id] = { status: "received", text: "Pending" };
                        incoming.push(friendship);
                    }
                }
                setRequestStatus(statuses);
                setSentRequests(sent);
                setIncomingRequests(incoming);
                setFriends(accepted);
            }
        } catch (error) {
            console.error("Error fetching users:", error.message || error);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (query) => {
        setSearchQuery(query);
        if (!query.trim()) {
            setFilteredUsers(allUsers);
        } else {
            const filtered = allUsers.filter(
                user =>
                    user.name?.toLowerCase().includes(query.toLowerCase()) ||
                    user.email?.toLowerCase().includes(query.toLowerCase())
            );
            setFilteredUsers(filtered);
        }
    };

    // Called when a request is accepted in Requests component
    const handleRequestAccepted = (requestorId, newFriend) => {
        // Update the People grid to show "Friends"
        setRequestStatus(prev => ({
            ...prev,
            [requestorId]: { status: "friends", text: "Friends" }
        }));
        // Add new friend directly to FriendList state
        setFriends(prev => [...prev, newFriend]);
        // Remove from incoming requests
        setIncomingRequests(prev => prev.filter(req => req.requestor_id !== requestorId));
    };

    // Called when a request is declined in Requests component
    const handleRequestDeclined = (requestorId) => {
        // Update the People grid to show "Add Friend" again
        setRequestStatus(prev => ({
            ...prev,
            [requestorId]: { status: "none", text: "Add Friend" }
        }));
        // Remove from incoming requests
        setIncomingRequests(prev => prev.filter(req => req.requestor_id !== requestorId));
    };

    // Called when a sent request is cancelled in SentRequests component
    const handleSentRequestCancelled = (receiverId) => {
        // Update the People grid to show "Add Friend" again
        setRequestStatus(prev => ({
            ...prev,
            [receiverId]: { status: "none", text: "Add Friend" }
        }));
        // Remove from sent requests
        setSentRequests(prev => prev.filter(req => req.receiver_id !== receiverId));
    };

    const handleSendFriendRequest = async (targetUserId) => {
        if (!currentUser) {
            console.error("Current user not loaded");
            return;
        }
        
        try {
            const { data, error } = await supabase
                .from("friends")
                .insert([{
                    requestor_id: currentUser.id,
                    receiver_id: targetUserId,
                    status: "pending"
                }])
                .select();

            if (error) throw error;

            // Update only the local requestStatus for the People grid
            setRequestStatus(prev => ({
                ...prev,
                [targetUserId]: { status: "pending", text: "Pending" }
            }));
            
            // Add new sent request directly to SentRequests state
            if (data && data.length > 0) {
                setSentRequests(prev => [data[0], ...prev]);
            }
        } catch (error) {
            console.error("Error sending request:", error.message || error);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-8">
                <div className="px-6">
                    <h1 className="text-4xl font-bold mb-2">Friends & Community</h1>
                    <p className="text-blue-100">Connect with people and manage your friend requests</p>
                </div>
            </div>

            <div className="px-6 py-8">
                {/* Main Content Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left Sidebar - Requests & Friends */}
                    <div className="lg:col-span-1 space-y-6">
                        {/* Requests & Friends Sections */}
                        <Card className="shadow-md border-0">
                            <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50 border-b">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Users size={20} className="text-purple-600" />
                                    Your Friends
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="pt-6">
                                <FriendList friends={friends} />
                            </CardContent>
                        </Card>

                        <Card className="shadow-md border-0">
                            <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Inbox size={20} className="text-blue-600" />
                                    Incoming Requests
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="pt-6">
                                <Requests 
                                  requests={incomingRequests}
                                  onRequestAccepted={handleRequestAccepted}
                                  onRequestDeclined={handleRequestDeclined}
                                />
                            </CardContent>
                        </Card>

                        <Card className="shadow-md border-0">
                            <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 border-b">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Send size={20} className="text-green-600" />
                                    Sent Requests
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="pt-6">
                                <SentRequests 
                                  sentRequests={sentRequests}
                                  onRequestCancelled={handleSentRequestCancelled}
                                />
                            </CardContent>
                        </Card>
                    </div>

                    {/* Right Content - People You May Know */}
                    <div className="lg:col-span-2">
                        <Card className="shadow-lg border-0">
                            <CardHeader className="bg-gradient-to-r from-indigo-50 to-blue-50 border-b">
                                <CardTitle className="text-2xl flex items-center gap-2">
                                    <Users size={24} className="text-indigo-600" />
                                    People You May Know
                                </CardTitle>
                                <p className="text-sm text-gray-600 mt-2">Discover and connect with new people</p>
                            </CardHeader>
                            <CardContent className="pt-6">
                                {/* Search Bar */}
                                <div className="mb-6">
                                    <div className="relative">
                                        <SearchIcon className="absolute left-3 top-3 text-gray-400" size={20} />
                                        <Input
                                            type="text"
                                            placeholder="Search by name or email..."
                                            value={searchQuery}
                                            onChange={(e) => handleSearch(e.target.value)}
                                            className="pl-10 border-gray-300 focus:border-indigo-500"
                                        />
                                    </div>
                                    <p className="text-xs text-gray-500 mt-2">
                                        Showing {filteredUsers.length} of {allUsers.length} people
                                    </p>
                                </div>

                                {/* People Grid */}
                                {loading ? (
                                    <div className="text-center py-12">
                                        <div className="animate-spin w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full mx-auto mb-4"></div>
                                        <p className="text-gray-600">Loading people...</p>
                                    </div>
                                ) : filteredUsers.length === 0 ? (
                                    <div className="text-center py-12">
                                        <Users size={40} className="mx-auto text-gray-400 mb-3" />
                                        <p className="text-gray-600 font-medium">No people found</p>
                                        <p className="text-gray-500 text-sm mt-1">Try a different search</p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {filteredUsers.map((user) => {
                                            const status = requestStatus[user.id];
                                            return (
                                                <div
                                                    key={user.id}
                                                    className="p-4 border border-gray-200 rounded-lg hover:border-indigo-300 hover:shadow-md transition-all"
                                                >
                                                    {/* Avatar */}
                                                    <div className="flex justify-center mb-4">
                                                        <Avatar className="w-16 h-16">
                                                            <AvatarImage
                                                                src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user.id}`}
                                                                alt={user.name}
                                                            />
                                                            <AvatarFallback className="bg-gradient-to-br from-indigo-500 to-purple-500 text-white font-bold text-xl">
                                                                {(user.name || 'U')?.charAt(0).toUpperCase()}
                                                            </AvatarFallback>
                                                        </Avatar>
                                                    </div>

                                                    {/* User Info */}
                                                    <div className="text-center mb-4">
                                                        <p className="font-semibold text-gray-900 truncate">
                                                            {user.name}
                                                        </p>
                                                        <p className="text-xs text-gray-500 truncate mt-1">
                                                            {user.email}
                                                        </p>
                                                    </div>

                                                    {/* Action Button */}
                                                    <Button
                                                        onClick={() => handleSendFriendRequest(user.id)}
                                                        disabled={status?.status !== "none"}
                                                        className={`w-full flex items-center justify-center gap-2 ${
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
                                                                <UserCheck size={16} />
                                                                Friends
                                                            </>
                                                        )}
                                                        {status?.status === "pending" && (
                                                            <>
                                                                <Clock size={16} />
                                                                Pending
                                                            </>
                                                        )}
                                                        {status?.status === "received" && (
                                                            <>
                                                                <Clock size={16} />
                                                                Pending
                                                            </>
                                                        )}
                                                        {status?.status === "none" && (
                                                            <>
                                                                <UserPlus size={16} />
                                                                Add Friend
                                                            </>
                                                        )}
                                                    </Button>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Friends;