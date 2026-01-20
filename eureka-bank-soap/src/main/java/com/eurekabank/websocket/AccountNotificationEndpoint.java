package com.eurekabank.websocket;

import com.eurekabank.model.Account;
import com.eurekabank.repository.AccountRepository;
import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import jakarta.websocket.*;
import jakarta.websocket.server.ServerEndpoint;

import java.io.IOException;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArraySet;

/**
 * WebSocket endpoint for real-time account status notifications.
 * Handles broadcasting account lock/unlock and transaction events to all connected clients.
 */
@ServerEndpoint("/ws/accounts")
public class AccountNotificationEndpoint {

    private static final Set<Session> sessions = new CopyOnWriteArraySet<>();
    private static final Map<Session, String> sessionTellerMap = new ConcurrentHashMap<>();
    private static final Gson gson = new GsonBuilder().setPrettyPrinting().create();

    @OnOpen
    public void onOpen(Session session) {
        sessions.add(session);
        System.out.println("WebSocket connection opened: " + session.getId());
        
        // Send current state of all accounts to the new client
        sendInitialState(session);
    }

    @OnMessage
    public void onMessage(String message, Session session) {
        try {
            // Parse incoming message
            Map<String, Object> data = gson.fromJson(message, Map.class);
            String action = (String) data.get("action");
            
            if ("register".equals(action)) {
                String tellerId = (String) data.get("tellerId");
                sessionTellerMap.put(session, tellerId);
                System.out.println("Teller registered: " + tellerId);
                
                // Send confirmation
                sendMessage(session, createResponse("registered", "Teller " + tellerId + " registered successfully", null));
            } else if ("ping".equals(action)) {
                sendMessage(session, createResponse("pong", "OK", null));
            }
        } catch (Exception e) {
            System.err.println("Error processing WebSocket message: " + e.getMessage());
        }
    }

    @OnClose
    public void onClose(Session session, CloseReason reason) {
        sessions.remove(session);
        String tellerId = sessionTellerMap.remove(session);
        
        System.out.println("WebSocket connection closed: " + session.getId() + 
                          ", reason: " + reason.getReasonPhrase());
        
        // Force unlock any accounts locked by this teller
        if (tellerId != null) {
            AccountRepository.getInstance().forceUnlockByTeller(tellerId);
        }
    }

    @OnError
    public void onError(Session session, Throwable throwable) {
        System.err.println("WebSocket error for session " + session.getId() + ": " + throwable.getMessage());
    }

    /**
     * Send initial state of all accounts to a newly connected client
     */
    private void sendInitialState(Session session) {
        try {
            Map<String, Object> response = new ConcurrentHashMap<>();
            response.put("type", "INITIAL_STATE");
            response.put("accounts", AccountRepository.getInstance().getAllAccounts());
            response.put("timestamp", System.currentTimeMillis());
            
            sendMessage(session, gson.toJson(response));
        } catch (Exception e) {
            System.err.println("Error sending initial state: " + e.getMessage());
        }
    }

    /**
     * Broadcast account update to all connected clients
     */
    public static void broadcastAccountUpdate(Account account, String eventType) {
        Map<String, Object> response = new ConcurrentHashMap<>();
        response.put("type", eventType);
        response.put("account", account);
        response.put("timestamp", System.currentTimeMillis());
        
        String message = gson.toJson(response);
        
        for (Session session : sessions) {
            if (session.isOpen()) {
                try {
                    sendMessage(session, message);
                } catch (Exception e) {
                    System.err.println("Error broadcasting to session " + session.getId() + ": " + e.getMessage());
                }
            }
        }
    }

    /**
     * Broadcast message to all connected clients
     */
    public static void broadcast(String message) {
        for (Session session : sessions) {
            if (session.isOpen()) {
                try {
                    sendMessage(session, message);
                } catch (Exception e) {
                    System.err.println("Error broadcasting message: " + e.getMessage());
                }
            }
        }
    }

    /**
     * Send message to specific session
     */
    private static void sendMessage(Session session, String message) {
        try {
            synchronized (session) {
                if (session.isOpen()) {
                    session.getBasicRemote().sendText(message);
                }
            }
        } catch (IOException e) {
            System.err.println("Error sending message: " + e.getMessage());
        }
    }

    /**
     * Create a standard response message
     */
    private String createResponse(String type, String message, Object data) {
        Map<String, Object> response = new ConcurrentHashMap<>();
        response.put("type", type);
        response.put("message", message);
        response.put("timestamp", System.currentTimeMillis());
        if (data != null) {
            response.put("data", data);
        }
        return gson.toJson(response);
    }

    /**
     * Get number of connected sessions
     */
    public static int getConnectedCount() {
        return sessions.size();
    }

    /**
     * Get teller ID for a session
     */
    public static String getTellerId(Session session) {
        return sessionTellerMap.get(session);
    }
}
