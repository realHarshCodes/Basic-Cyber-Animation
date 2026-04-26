Cyber Network Attack 3D Simulation
Overview

This project is a 3D visualization system that simulates different types of computer network attacks. It provides an interactive environment where users can observe how cyber threats propagate through a network and affect its performance in real time.

The system models a network of servers, routers, and client nodes, with animated data packets traveling between them. When attacks are triggered, the behavior of packets and nodes changes to represent real-world attack scenarios.

Objective

The objective of this project is to simplify the understanding of cybersecurity concepts by using real-time 3D animation and interaction. It is designed for educational purposes, demonstrations, and basic research in network security.

Key Features
Real-time 3D network visualization
Interactive simulation of multiple cyber attacks
Dynamic packet movement with animation
Network health monitoring system
Traffic congestion visualization
Node-level interaction and inspection
Audio feedback for attack events
Network Model

The simulation is based on a structured network model:

Nodes: Represent devices such as servers, routers, and clients
Edges: Represent connections between devices
Packets: Represent data transfer across the network
Attack Simulations
DDoS Attack

Simulates a high volume of traffic targeting the server, causing congestion and degradation of network performance.

Malware Attack

Demonstrates how malicious software spreads across connected nodes, infecting multiple systems.

Phishing Attack

Targets client nodes and simulates deceptive interactions that compromise user systems.

Brute Force Attack

Represents repeated unauthorized access attempts on a server, eventually leading to system compromise.

Man-in-the-Middle (MITM)

Shows how an attacker intercepts and reroutes communication between nodes.

Zero-Day Attack

Simulates a sudden and critical attack exploiting unknown vulnerabilities in the system.

System Output

The simulation provides real-time metrics including:

Network health percentage
Number of active threats
Number of affected systems
Packet transmission count
Network congestion levels
Technologies Used
HTML
CSS
JavaScript
Three.js (for 3D visualization)
Web Audio API
How It Works
The network is initialized with nodes and connections
Data packets move between nodes under normal conditions
When an attack is triggered:
Packet behavior changes
Nodes become affected (infected or stressed)
Network congestion increases
System metrics update in real time
Applications
Cybersecurity education
Academic projects and demonstrations
Visualization of network behavior
Interactive learning tools
