package com.eurekabank.config;

import com.eurekabank.websocket.AccountNotificationEndpoint;
import jakarta.servlet.ServletContextEvent;
import jakarta.servlet.ServletContextListener;
import jakarta.servlet.annotation.WebListener;
import jakarta.websocket.DeploymentException;
import jakarta.websocket.server.ServerContainer;
import jakarta.websocket.server.ServerEndpointConfig;

/**
 * Application lifecycle listener for WebSocket configuration
 */
@WebListener
public class WebSocketConfig implements ServletContextListener {

    @Override
    public void contextInitialized(ServletContextEvent sce) {
        System.out.println("Eureka Bank Application Starting...");
        
        // Get the WebSocket container
        ServerContainer serverContainer = (ServerContainer) sce.getServletContext()
                .getAttribute("jakarta.websocket.server.ServerContainer");
        
        if (serverContainer != null) {
            try {
                // Configure WebSocket endpoint
                serverContainer.addEndpoint(AccountNotificationEndpoint.class);
                System.out.println("WebSocket endpoint registered: /ws/accounts");
            } catch (DeploymentException e) {
                System.err.println("Failed to deploy WebSocket endpoint: " + e.getMessage());
            }
        } else {
            System.out.println("WebSocket container not available (may be auto-configured)");
        }
        
        System.out.println("Eureka Bank Application Started Successfully!");
    }

    @Override
    public void contextDestroyed(ServletContextEvent sce) {
        System.out.println("Eureka Bank Application Shutting Down...");
    }
}
