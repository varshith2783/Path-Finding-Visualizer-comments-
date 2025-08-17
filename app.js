// Graph Pathfinder Application - Fixed Version
class GraphPathfinder {
    constructor() {
        //this .state is like a memory storage it is a constructor and when anything happens like addtiion of node and all this is updated 
        this.state = {
            nodes: [],
            edges: [],
            nodeCounter: 1,
            startNode: null,
            endNode: null,
            selectedNode: null,
            isDragging: false,
            dragStartPos: { x: 0, y: 0 },
            dragOffset: { x: 0, y: 0 },
            isAddingEdges: false,
            firstSelectedNode: null,
            isAnimating: false,
            contextNode: null,
            dragThreshold: 5,
            hasMoved: false
        };

        this.speeds = {
            slow: 1000,
            medium: 500,
            fast: 200
        };
        //This function connects JavaScript to the HTML page.(tells which button is chosen or clicked)
        this.initializeElements();
        //Event listeners are like guards waiting for user actions. or clicks reset, the event listener detects it and calls the correct function
        this.attachEventListeners();
        this.updateStats();
    }

    //Connects JS to HTML by getElementById for the canvas, buttons, selects, labels, and context menu items.Stores those elements on this so other methods can use them.
    initializeElements() {
        //DOM (document object model ) manipulation i.e how docs are connected to web page is done here getElementByID is used to join this with the html to control them buttons
        this.graphContainer = document.getElementById('graph-container');
        this.nodeCountEl = document.getElementById('node-count');
        this.edgeCountEl = document.getElementById('edge-count');
        this.pathLengthEl = document.getElementById('path-length');
        this.currentAlgoEl = document.getElementById('current-algo');
        this.algorithmSelect = document.getElementById('algorithm');
        this.speedSelect = document.getElementById('speed');
        //findPathBtn links to the "Find Path" button. This way, when a user clicks a button, the code knows which function to run. This is DOM manipulation
        this.findPathBtn = document.getElementById('find-path');
        this.resetBtn = document.getElementById('reset');
        this.addEdgeBtn = document.getElementById('add-edge-btn');
        this.modeIndicator = document.getElementById('mode-indicator');
        this.contextMenu = document.getElementById('context-menu');

        // Context menu items
        this.setStartBtn = document.getElementById('set-start');
        this.setEndBtn = document.getElementById('set-end');
        this.removeRoleBtn = document.getElementById('remove-role');
        this.deleteNodeBtn = document.getElementById('delete-node');

        this.updateAlgorithmDisplay();
    }

    attachEventListeners() {
        // Canvas events
        this.graphContainer.addEventListener('click', (e) => this.handleCanvasClick(e));
        this.graphContainer.addEventListener('contextmenu', (e) => this.handleRightClick(e));
        
        // Document-level mouse events for dragging
        document.addEventListener('mousedown', (e) => this.handleMouseDown(e));
        document.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        document.addEventListener('mouseup', (e) => this.handleMouseUp(e));

        // Control events
        this.findPathBtn.addEventListener('click', (e) => {
            e.preventDefault();
            this.findShortestPath();
        });
        
        this.resetBtn.addEventListener('click', (e) => {
            e.preventDefault();
            this.resetGraph();
        });
        
        this.addEdgeBtn.addEventListener('click', (e) => {
            e.preventDefault();
            this.toggleAddEdgeMode();
        });
        
        this.algorithmSelect.addEventListener('change', () => this.updateAlgorithmDisplay());

        // Context menu events
        this.setStartBtn.addEventListener('click', () => this.setNodeRole('start'));
        this.setEndBtn.addEventListener('click', () => this.setNodeRole('end'));
        this.removeRoleBtn.addEventListener('click', () => this.setNodeRole('normal'));
        this.deleteNodeBtn.addEventListener('click', () => this.deleteNode());

        // Global events
        document.addEventListener('click', (e) => this.hideContextMenu(e));
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));

        // Prevent default drag behavior
        this.graphContainer.addEventListener('dragstart', (e) => e.preventDefault());
        this.graphContainer.addEventListener('selectstart', (e) => e.preventDefault());
    }
   //how handleCanvasClick runs. It checks if I didn’t click on an existing node, then calls createNode to generate a new node element dynamically.

    handleCanvasClick(e) {
        if (this.state.isAnimating) return;

        // Hide context menu
        this.hideContextMenu();

        // Don't create nodes if clicking on existing elements
        if (e.target.classList.contains('node') || 
            e.target.classList.contains('weight-input') ||
            e.target !== this.graphContainer) {
            return;
        }

        // Only create nodes if clicking on empty canvas and not in edge mode
        if (!this.state.isAddingEdges) {
            this.createNode(e);
        }
    }

    //They figure out which node was clicked, store its position, and prepare it to move with the mouse.
   // If the user pressed on a .node element, finds the matching node object and starts node interaction
    handleMouseDown(e) {
        if (this.state.isAnimating) return;
        //It checks if the element that was clicked (e.target) has the class node.
        if (e.target.classList.contains('node')) {
            e.preventDefault();
            //stops from bubbling the DOM 
            e.stopPropagation();
            //It searches through the component's state (this.state.nodes) to find the node object that corresponds to the clicked DOM element.
            const node = this.state.nodes.find(n => n.element === e.target);
            if (node) {
                this.startNodeInteraction(node, e);
            }
        }
    }

    //They figure out which node was clicked, store its position, and prepare it to move with the mouse.
    //Marks this node as selectedNode, resets hasMoved, and stores the initial mouse position.
    startNodeInteraction(node, e) {
        this.state.selectedNode = node;
        this.state.hasMoved = false;
        //is a DOM method that returns the position and size of an element relative to the viewport.
        const rect = this.graphContainer.getBoundingClientRect();
        this.state.dragStartPos = {
            x: e.clientX,
            y: e.clientY
        };
        //relative position of mouse and node
        this.state.dragOffset = {
            x: e.clientX - rect.left - (node.x - 20),
            y: e.clientY - rect.top - (node.y - 20)
        };
        //Changes the cursor to 'grabbing' to indicate drag mode visually.
        node.element.style.cursor = 'grabbing';
        document.body.style.cursor = 'grabbing';
    }

    handleMouseMove(e) {
        //Sets hasMoved once movement passes dragThreshold to distinguish drag vs simple click.
        if (!this.state.selectedNode) return;

        const moveDistance = Math.sqrt(
            Math.pow(e.clientX - this.state.dragStartPos.x, 2) + 
            Math.pow(e.clientY - this.state.dragStartPos.y, 2)
        );

        if (moveDistance > this.state.dragThreshold) {
            this.state.hasMoved = true;
            if (!this.state.isDragging) {
                this.state.isDragging = true;
                this.state.selectedNode.element.classList.add('dragging');
            }
        }

        if (this.state.isDragging) {
            this.dragNode(e);
        }
    }


    //Runs when you release the mouse button.Stops dragging and resets cursor.If the node didn’t actually move, it treats it as a simple click.
    handleMouseUp(e) {
        //
        if (this.state.selectedNode) {
            const node = this.state.selectedNode;
            
            // Reset cursor
            node.element.style.cursor = 'move';
            document.body.style.cursor = '';
            node.element.classList.remove('dragging');
            
            if (!this.state.hasMoved) {
                // This was a click, not a drag
                //If the mouse didn’t move enough to be a drag, treat it as a simple click and call the appropriate handler.
                this.handleNodeClick(node, e);
            }
            
            this.state.selectedNode = null;
            this.state.isDragging = false;
            this.state.hasMoved = false;
        }
    }
    // 

    handleNodeClick(node, e) {
        e.stopPropagation();
        //If the app is in edge-adding mode, it triggers logic to create a connection (edge) from/to this node.
        if (this.state.isAddingEdges) {
            this.handleEdgeCreation(node);
        }
    }

    handleEdgeCreation(node) {
        if (!this.state.firstSelectedNode) {
            // First node selection
            //Saves the clicked node as the first node.Visually marks it as selected.

            this.state.firstSelectedNode = node;
            node.element.classList.add('selected');
            this.updateModeIndicator('Select second node');
            //If a node is already selected as the first node, and the user clicks a different node...
            //How do you prevent duplicate edges=> By checking if an edge already exists in the edge list
        } else if (this.state.firstSelectedNode !== node) {
            // Second node selection - create edge
            this.createEdge(this.state.firstSelectedNode, node);
            this.state.firstSelectedNode.element.classList.remove('selected');
            this.state.firstSelectedNode = null;
            this.updateModeIndicator('Edge Mode - Click two nodes');
        }
    }
//Intercepts right-clicks to disable the browser's default context menu.If the click is on a node, it shows a custom context menu for that node.Otherwise, it hides any currently visible context menu.
    handleRightClick(e) {
        //Stops the browser’s default context menu from showing.
        e.preventDefault();
        //Prevents the event from affecting other parts of the UI.
        e.stopPropagation();
        
        if (e.target.classList.contains('node')) {
            const node = this.state.nodes.find(n => n.element === e.target);
            if (node) {
                this.showContextMenu(e, node);
            }
        } else {
            this.hideContextMenu();
        }
    }

    dragNode(e) {
        if (!this.state.selectedNode || !this.state.isDragging) return;
        //Updates the position of the dragged node continuously.
        const rect = this.graphContainer.getBoundingClientRect();
        /*e.clientX is the current horizontal position of the mouse.

        rect.left is the position of the container on the screen (how far it is from the left edge).

        this.state.dragOffset.x is the initial offset when dragging started (to avoid the node jumping around). */
        const newX = e.clientX - rect.left - this.state.dragOffset.x;
        const newY = e.clientY - rect.top - this.state.dragOffset.y;

        // Constrain to container bounds
        //This finds out the maximum possible horizontal position the node can have inside the container.
        const maxX = this.graphContainer.clientWidth - 40;
        const maxY = this.graphContainer.clientHeight - 40;
        //we ensure nodes donot leave the container By clamping the coordinates between container min/max.
        const constrainedX = Math.max(0, Math.min(newX, maxX));
        const constrainedY = Math.max(0, Math.min(newY, maxY));

        // Update node position
        this.state.selectedNode.x = constrainedX + 20;
        this.state.selectedNode.y = constrainedY + 20;
        this.state.selectedNode.element.style.left = `${constrainedX}px`;
        this.state.selectedNode.element.style.top = `${constrainedY}px`;

        // Update connected edges
        this.updateEdgesForNode(this.state.selectedNode);
    }

    createNode(e) {
/*getBoundingClientRect() gets the container’s position and size relative to the viewport.

e.clientX and e.clientY are the mouse coordinates relative to the viewport.

Subtracting rect.left and rect.top gives the mouse position inside the container.

The extra -20 offset is likely to center the node visually around the mouse pointer (assuming nodes are about 40x40 pixels).*/
        const rect = this.graphContainer.getBoundingClientRect();
        const x = e.clientX - rect.left - 20;
        const y = e.clientY - rect.top - 20;

        // Constrain to container bounds
        const maxX = this.graphContainer.clientWidth - 40;
        const maxY = this.graphContainer.clientHeight - 40;
        const constrainedX = Math.max(0, Math.min(x, maxX));
        const constrainedY = Math.max(0, Math.min(y, maxY));
        /* Creates a new div element.

        Assigns it a CSS class node so it can be styled.

         Sets its visible text to the current node count (a unique ID).*/ 
        const nodeElement = document.createElement('div');
        nodeElement.className = 'node';
        nodeElement.textContent = this.state.nodeCounter;
        nodeElement.style.left = `${constrainedX}px`;
        nodeElement.style.top = `${constrainedY}px`;
        /*The node is 40 pixels wide and tall.

        When you set left and top, you’re moving the top-left corner of the node.

        But when you store x and y in the code, you want to remember the center point of the node.

        Since the center is 20 pixels to the right and 20 pixels down from the top-left corner, you add 20 to x and y. */
        const node = {
            id: this.state.nodeCounter,
            element: nodeElement,
            /*Why +20:
The +20 is because the node is 40px wide. To center it at a point, you need to shift it by half the width (which is 20px) so that its center is exactly at that point.

If you want the node’s center at constrainedX = 100px, you add 20px to make sure the node’s center is at 100px and not its top-left corner.

Why -20:
When you’re dragging the node, you want the mouse pointer to be aligned with the center of the node. 
But when you start dragging, you calculate the difference between the mouse and the node’s top-left corner.
 So, you subtract 20 from the node's position to make the mouse move along with the center of the node. */
            x: constrainedX + 20,
            y: constrainedY + 20,
            edges: [],
            role: 'normal'
        };

        this.state.nodes.push(node);
        this.graphContainer.appendChild(nodeElement);
        this.state.nodeCounter++;
        this.updateStats();
    }

    createEdge(node1, node2) {
        // Check if edge already exists
        //Here, we search through the existing edges (this.state.edges) to see if an edge exists between node1 and node2 in either direction. 
        // If it does, we show an alert and return early to prevent creating a duplicate edge.
        const existingEdge = this.state.edges.find(edge => 
            (edge.node1.id === node1.id && edge.node2.id === node2.id) ||
            (edge.node1.id === node2.id && edge.node2.id === node1.id)
        );

        if (existingEdge) {
            alert('Edge already exists between these nodes!');
            return;
        }

        // Create edge element
        const edgeElement = document.createElement('div');
        edgeElement.className = 'edge';

        // Create weight input
        const weightInput = document.createElement('input');
        weightInput.type = 'number';
        weightInput.className = 'weight-input';
        weightInput.value = '1';
        weightInput.min = '1';
        weightInput.addEventListener('click', (e) => e.stopPropagation());
        // If the value is less than 1, reset it to 1
        weightInput.addEventListener('change', (e) => {
            if (e.target.value < 1) e.target.value = 1;
        });
//Now, we create an object to store all the information about this edge. 
// This includes the ID, nodes involved, visual element, weight input, and a helper to get the weight.
        const edgeData = {
            id: `edge-${Date.now()}-${node1.id}-${node2.id}`,
            node1: node1,
            node2: node2,
            element: edgeElement,
            weightInput: weightInput,
            get weight() { return parseInt(this.weightInput.value) || 1; }
        };

        // Add to collections
        this.state.edges.push(edgeData);
        node1.edges.push(edgeData);
        node2.edges.push(edgeData);

        // Add to DOM
        //Now, we need to update the user interface. We add the edge element and weight input to the
        //  DOM so the user can see and interact with them.
        this.graphContainer.appendChild(edgeElement);
        this.graphContainer.appendChild(weightInput);

        // Position edge
        this.updateEdgePosition(edgeData);
        this.updateStats();
    }

    //Get the positions of the nodes:
    updateEdgePosition(edge) {
        const x1 = edge.node1.x;
        const y1 = edge.node1.y;
        const x2 = edge.node2.x;
        const y2 = edge.node2.y;
//const length = Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));

        const length = Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
        
        const angle = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;

        edge.element.style.width = `${length}px`;
        edge.element.style.left = `${x1}px`;
        edge.element.style.top = `${y1}px`;
        edge.element.style.transform = `rotate(${angle}deg)`;

        // Position weight input at midpoint
        const midX = (x1 + x2) / 2 - 25;
        const midY = (y1 + y2) / 2 - 15;
        edge.weightInput.style.left = `${midX}px`;
        edge.weightInput.style.top = `${midY}px`;
    }

    updateEdgesForNode(node) {
        node.edges.forEach(edge => {
            this.updateEdgePosition(edge);
        });
    }

    toggleAddEdgeMode() {
        this.state.isAddingEdges = !this.state.isAddingEdges;
        
        if (this.state.isAddingEdges) {
            this.addEdgeBtn.classList.remove('btn--secondary');
            this.addEdgeBtn.classList.add('btn--primary');
            this.updateModeIndicator('Edge Mode - Click two nodes');
            this.graphContainer.classList.add('edge-creation-mode');
        } else {
            this.addEdgeBtn.classList.remove('btn--primary');
            this.addEdgeBtn.classList.add('btn--secondary');
            this.updateModeIndicator('Node Mode');
            this.graphContainer.classList.remove('edge-creation-mode');
            
            // Reset edge creation state
            if (this.state.firstSelectedNode) {
                this.state.firstSelectedNode.element.classList.remove('selected');
                this.state.firstSelectedNode = null;
            }
        }
    }

    updateModeIndicator(text) {
        this.modeIndicator.innerHTML = `<i class="fas fa-${this.state.isAddingEdges ? 'link' : 'mouse-pointer'}"></i> ${text}`;
        if (this.state.isAddingEdges) {
            this.modeIndicator.classList.add('active');
        } else {
            this.modeIndicator.classList.remove('active');
        }
    }

    showContextMenu(e, node) {
        this.state.contextNode = node;
        
        // Position context menu
        const x = Math.min(e.clientX, window.innerWidth - 200);
        const y = Math.min(e.clientY, window.innerHeight - 150);
        
        this.contextMenu.style.left = `${x}px`;
        this.contextMenu.style.top = `${y}px`;
        this.contextMenu.classList.remove('hidden');

        // Update menu items based on node state
        this.setStartBtn.style.display = node.role !== 'start' ? 'flex' : 'none';
        this.setEndBtn.style.display = node.role !== 'end' ? 'flex' : 'none';
        this.removeRoleBtn.style.display = node.role !== 'normal' ? 'flex' : 'none';
    }

    hideContextMenu(e) {
        if (e && this.contextMenu.contains(e.target)) return;
        this.contextMenu.classList.add('hidden');
        this.state.contextNode = null;
    }

    setNodeRole(role) {
        if (!this.state.contextNode) return;

        const node = this.state.contextNode;
        
        // Remove previous role classes
        node.element.classList.remove('start', 'end', 'path');
        
        if (role === 'start') {
            // Remove start from other nodes
            if (this.state.startNode && this.state.startNode !== node) {
                this.state.startNode.role = 'normal';
                this.state.startNode.element.classList.remove('start');
            }
            
            node.role = 'start';
            node.element.classList.add('start');
            this.state.startNode = node;
        } else if (role === 'end') {
            // Remove end from other nodes
            if (this.state.endNode && this.state.endNode !== node) {
                this.state.endNode.role = 'normal';
                this.state.endNode.element.classList.remove('end');
            }
            
            node.role = 'end';
            node.element.classList.add('end');
            this.state.endNode = node;
        } else {
            node.role = 'normal';
            if (this.state.startNode === node) this.state.startNode = null;
            if (this.state.endNode === node) this.state.endNode = null;
        }

        this.hideContextMenu();
    }

    deleteNode() {
        if (!this.state.contextNode) return;

        const node = this.state.contextNode;
        
        // Remove all edges connected to this node
        const edgesToRemove = [...node.edges];
        edgesToRemove.forEach(edge => {
            this.removeEdge(edge);
        });

        // Remove node from DOM and state
        node.element.remove();
        this.state.nodes = this.state.nodes.filter(n => n.id !== node.id);

        // Update references
        if (this.state.startNode === node) this.state.startNode = null;
        if (this.state.endNode === node) this.state.endNode = null;

        this.hideContextMenu();
        this.updateStats();
    }

    removeEdge(edge) {
        // Remove from DOM
        if (edge.element && edge.element.parentNode) edge.element.remove();
        if (edge.weightInput && edge.weightInput.parentNode) edge.weightInput.remove();

        // Remove from nodes
        edge.node1.edges = edge.node1.edges.filter(e => e.id !== edge.id);
        edge.node2.edges = edge.node2.edges.filter(e => e.id !== edge.id);

        // Remove from state
        this.state.edges = this.state.edges.filter(e => e.id !== edge.id);
    }

    resetGraph() {
        // Clear DOM
        this.graphContainer.innerHTML = '';
        
        // Reset state
        this.state = {
            nodes: [],
            edges: [],
            nodeCounter: 1,
            startNode: null,
            endNode: null,
            selectedNode: null,
            isDragging: false,
            dragStartPos: { x: 0, y: 0 },
            dragOffset: { x: 0, y: 0 },
            isAddingEdges: false,
            firstSelectedNode: null,
            isAnimating: false,
            contextNode: null,
            dragThreshold: 5,
            hasMoved: false
        };

        // Reset UI
        this.addEdgeBtn.classList.remove('btn--primary');
        this.addEdgeBtn.classList.add('btn--secondary');
        this.updateModeIndicator('Node Mode');
        this.graphContainer.classList.remove('edge-creation-mode');
        this.findPathBtn.disabled = false;
        document.body.style.cursor = '';
        
        this.updateStats();
        this.hideContextMenu();
    }

    async findShortestPath() {
        if (!this.state.startNode || !this.state.endNode) {
            alert('Please set both start and end nodes by right-clicking on nodes!');
            return;
        }

        if (this.state.startNode === this.state.endNode) {
            alert('Start and end nodes must be different!');
            return;
        }

        this.state.isAnimating = true;
        this.findPathBtn.disabled = true;
        
        // Clear previous path
        this.clearPath();

        const algorithm = this.algorithmSelect.value;
        const speed = this.speeds[this.speedSelect.value];

        try {
            const path = this.runPathfindingAlgorithm(algorithm);
            if (path && path.length > 0) {
                await this.animatePath(path, speed);
                this.calculatePathLength(path);
            } else {
                alert('No path found between start and end nodes!');
            }
        } catch (error) {
            console.error('Pathfinding error:', error);
            alert('Error occurred while finding path!');
        }

        this.state.isAnimating = false;
        this.findPathBtn.disabled = false;
    }

    runPathfindingAlgorithm(algorithm) {
        switch (algorithm) {
            case 'dijkstra':
                return this.dijkstra();
            case 'aStar':
                return this.aStar();
            case 'bfs':
                return this.bfs();
            case 'dfs':
                return this.dfs();
            default:
                return this.dijkstra();
        }
    }

    dijkstra() {
        const distances = new Map();
        const previous = new Map();
        const unvisited = new Set();

        // Initialize
        this.state.nodes.forEach(node => {
            distances.set(node.id, node === this.state.startNode ? 0 : Infinity);
            unvisited.add(node);
        });

        while (unvisited.size > 0) {
            // Find node with minimum distance
            let current = null;
            let minDistance = Infinity;
            
            for (const node of unvisited) {
                const dist = distances.get(node.id);
                if (dist < minDistance) {
                    minDistance = dist;
                    current = node;
                }
            }

            if (!current || minDistance === Infinity) break;
            
            unvisited.delete(current);

            if (current === this.state.endNode) break;

            // Check neighbors
            current.edges.forEach(edge => {
                const neighbor = edge.node1 === current ? edge.node2 : edge.node1;
                if (!unvisited.has(neighbor)) return;

                const alt = distances.get(current.id) + edge.weight;
                if (alt < distances.get(neighbor.id)) {
                    distances.set(neighbor.id, alt);
                    previous.set(neighbor.id, current.id);
                }
            });
        }

        return this.reconstructPath(previous, this.state.endNode.id);
    }

    bfs() {
        const queue = [this.state.startNode];
        const visited = new Set([this.state.startNode.id]);
        const previous = new Map();

        while (queue.length > 0) {
            const current = queue.shift();
            
            if (current === this.state.endNode) {
                return this.reconstructPath(previous, this.state.endNode.id);
            }

            current.edges.forEach(edge => {
                const neighbor = edge.node1 === current ? edge.node2 : edge.node1;
                if (!visited.has(neighbor.id)) {
                    visited.add(neighbor.id);
                    previous.set(neighbor.id, current.id);
                    queue.push(neighbor);
                }
            });
        }

        return null;
    }

    dfs() {
        const stack = [this.state.startNode];
        const visited = new Set();
        const previous = new Map();

        while (stack.length > 0) {
            const current = stack.pop();
            
            if (visited.has(current.id)) continue;
            visited.add(current.id);
            
            if (current === this.state.endNode) {
                return this.reconstructPath(previous, this.state.endNode.id);
            }

            current.edges.forEach(edge => {
                const neighbor = edge.node1 === current ? edge.node2 : edge.node1;
                if (!visited.has(neighbor.id)) {
                    if (!previous.has(neighbor.id)) {
                        previous.set(neighbor.id, current.id);
                    }
                    stack.push(neighbor);
                }
            });
        }

        return null;
    }

    aStar() {
        const openSet = [this.state.startNode];
        const closedSet = new Set();
        const gScore = new Map();
        const fScore = new Map();
        const previous = new Map();

        // Initialize scores
        this.state.nodes.forEach(node => {
            gScore.set(node.id, node === this.state.startNode ? 0 : Infinity);
            fScore.set(node.id, node === this.state.startNode ? this.heuristic(node, this.state.endNode) : Infinity);
        });

        while (openSet.length > 0) {
            // Find node with lowest fScore
            let current = openSet[0];
            let lowestIndex = 0;
            
            for (let i = 1; i < openSet.length; i++) {
                if (fScore.get(openSet[i].id) < fScore.get(current.id)) {
                    current = openSet[i];
                    lowestIndex = i;
                }
            }

            if (current === this.state.endNode) {
                return this.reconstructPath(previous, this.state.endNode.id);
            }

            openSet.splice(lowestIndex, 1);
            closedSet.add(current.id);

            current.edges.forEach(edge => {
                const neighbor = edge.node1 === current ? edge.node2 : edge.node1;
                if (closedSet.has(neighbor.id)) return;

                const tentativeGScore = gScore.get(current.id) + edge.weight;

                if (!openSet.includes(neighbor)) {
                    openSet.push(neighbor);
                } else if (tentativeGScore >= gScore.get(neighbor.id)) {
                    return;
                }

                previous.set(neighbor.id, current.id);
                gScore.set(neighbor.id, tentativeGScore);
                fScore.set(neighbor.id, tentativeGScore + this.heuristic(neighbor, this.state.endNode));
            });
        }

        return null;
    }

    heuristic(node1, node2) {
        return Math.sqrt(Math.pow(node2.x - node1.x, 2) + Math.pow(node2.y - node1.y, 2));
    }

    reconstructPath(previous, endNodeId) {
        const path = [];
        let current = endNodeId;

        while (current !== undefined) {
            const node = this.state.nodes.find(n => n.id === current);
            if (node) {
                path.unshift(node);
                current = previous.get(current);
            } else {
                break;
            }
        }

        return path.length > 1 ? path : null;
    }

    async animatePath(path, speed) {
        for (let i = 0; i < path.length; i++) {
            const node = path[i];
            if (node.role !== 'start' && node.role !== 'end') {
                node.element.classList.add('path');
            }

            if (i < path.length - 1) {
                const nextNode = path[i + 1];
                const edge = this.state.edges.find(e => 
                    (e.node1 === node && e.node2 === nextNode) ||
                    (e.node1 === nextNode && e.node2 === node)
                );
                
                if (edge) {
                    edge.element.classList.add('path');
                }
            }

            await new Promise(resolve => setTimeout(resolve, speed));
        }
    }

    calculatePathLength(path) {
        let totalLength = 0;
        
        for (let i = 0; i < path.length - 1; i++) {
            const edge = this.state.edges.find(e => 
                (e.node1 === path[i] && e.node2 === path[i + 1]) ||
                (e.node1 === path[i + 1] && e.node2 === path[i])
            );
            
            if (edge) {
                totalLength += edge.weight;
            }
        }

        this.pathLengthEl.textContent = totalLength;
    }

    clearPath() {
        this.state.nodes.forEach(node => {
            if (node.role !== 'start' && node.role !== 'end') {
                node.element.classList.remove('path');
            }
        });

        this.state.edges.forEach(edge => {
            edge.element.classList.remove('path');
        });

        this.pathLengthEl.textContent = '-';
    }

    updateStats() {
        this.nodeCountEl.textContent = this.state.nodes.length;
        this.edgeCountEl.textContent = this.state.edges.length;
    }

    updateAlgorithmDisplay() {
        const selectedOption = this.algorithmSelect.options[this.algorithmSelect.selectedIndex];
        this.currentAlgoEl.textContent = selectedOption.text.replace('Algorithm', '').replace('Search', '').trim();
    }

    handleKeyDown(e) {
        if (this.state.isAnimating) return;

        switch (e.key.toLowerCase()) {
            case 'a':
                e.preventDefault();
                this.toggleAddEdgeMode();
                break;
            case 'escape':
                if (this.state.isAddingEdges) {
                    this.toggleAddEdgeMode();
                }
                this.hideContextMenu();
                break;
            case 'r':
                e.preventDefault();
                this.resetGraph();
                break;
            case ' ':
                e.preventDefault();
                if (!this.state.isAnimating) {
                    this.findShortestPath();
                }
                break;
            case 'delete':
                if (this.state.contextNode) {
                    this.deleteNode();
                }
                break;
        }
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    new GraphPathfinder();
});