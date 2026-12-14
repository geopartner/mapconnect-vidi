/*
 * @author     Gunnar Jul Jensen <gjj@geopartner.dk>
 * @copyright  2026 Geopartner Landinspektører A/S
 * @license    http://www.gnu.org/licenses/#AGPL  GNU AFFERO GENERAL PUBLIC LICENSE 3
 */

import { Minimize } from "@material-ui/icons";
import { toPathSchema } from "@rjsf/utils";
import React from "react";
import { max, min } from "underscore";

const RESIZE_CURSORS = {
    n: 'ns-resize',
    s: 'ns-resize',
    e: 'ew-resize',
    w: 'ew-resize',
    ne: 'nesw-resize',
    sw: 'nesw-resize',
    nw: 'nwse-resize',
    se: 'nwse-resize'
};


class DraggableBox extends React.Component {
    
    static defaultProps = {
        initialStyle: {
            bottom: '10px',
            height: '650px',
            maxHeight: '650px',
            right: '75px',
            width: '1200px'
        },
        minimizedStyle : {
            bottom: '10px',
            height: '80px',
            maxHeight: '80px',
            right: '75px',
            width: '1200px'
        },
        minWidth: 200,
        minHeight: 80
    };
    
    
    constructor(props) {
        super(props);

        this.state = {
            dragInfo: {
                x: 100,
                y: 100,
                offsetX: 0,
                offsetY: 0
            },
            isDragging: false,
            isResizing: false,
            isMaximized: true

        };
        this.isUserResizing = false;
        this.boxRef = React.createRef();
    }

    componentDidMount() {
        this.setState({ isResizing: false });
        this.setState({ isDragging: false });
    }

    componentWillUnmount() {
        window.removeEventListener("mousemove", this.handleMouseMove);
        window.removeEventListener("mouseup", this.handleMouseUp);
        window.removeEventListener("mousemove", this.handleResizeMove);
        window.removeEventListener("mouseup", this.handleResizeEnd);
    }

    handleMouseDown = (e) => {
        const rect = this.boxRef.current.getBoundingClientRect();
        const childrenNode = this.boxRef.current.querySelector(".draggable-children");
        if (childrenNode && childrenNode.contains(e.target)) {
            document.body.style.cursor = "grab";
            return;
        }

        this.setState({
            isDragging: true,
            dragInfo: {
                ...this.state.dragInfo,
                offsetX: e.clientX - rect.left,
                offsetY: e.clientY - rect.top,
                x: rect.left,
                y: rect.top
            }

        });
        document.body.style.cursor = "pointer";
        window.addEventListener("mousemove", this.handleMouseMove);
        window.addEventListener("mouseup", this.handleMouseUp);
    }

    handleResizeStart = (direction) => (e) => {
        // Prevent the box' own mousedown from starting a drag
        e.stopPropagation();
        e.preventDefault();
        const box = this.boxRef.current;
        if (!box) return;
        const computed = window.getComputedStyle(box);
        this.resizeInfo = {
            direction,
            startX: e.clientX,
            startY: e.clientY,
            left: parseFloat(computed.left) || 0,
            top: parseFloat(computed.top) || 0,
            width: parseFloat(computed.width) || box.offsetWidth,
            height: parseFloat(computed.height) || box.offsetHeight
        };
        // Switch to left/top based positioning so every edge can move independently
        box.style.left = `${this.resizeInfo.left}px`;
        box.style.top = `${this.resizeInfo.top}px`;
        box.style.right = 'auto';
        box.style.bottom = 'auto';
        box.style.maxHeight = 'none';

        this.isUserResizing = true;
        this.setState({ isResizing: true });
        document.body.style.cursor = RESIZE_CURSORS[direction];
        window.addEventListener("mousemove", this.handleResizeMove);
        window.addEventListener("mouseup", this.handleResizeEnd);
    }

    handleResizeMove = (e) => {
        const info = this.resizeInfo;
        const box = this.boxRef.current;
        if (!info || !box) return;
        const { minWidth, minHeight } = this.props;
        const clientX = Math.min(Math.max(e.clientX, 0), window.innerWidth);
        const clientY = Math.min(Math.max(e.clientY, 0), window.innerHeight);
        const dx = clientX - info.startX;
        const dy = clientY - info.startY;
        const dir = info.direction;

        let { left, top, width, height } = info;
        if (dir.includes('e')) {
            width = Math.max(minWidth, info.width + dx);
        }
        if (dir.includes('s')) {
            height = Math.max(minHeight, info.height + dy);
        }
        if (dir.includes('w')) {
            width = Math.max(minWidth, info.width - dx);
            left = info.left + (info.width - width);
        }
        if (dir.includes('n')) {
            height = Math.max(minHeight, info.height - dy);
            top = info.top + (info.height - height);
        }

        box.style.left = `${left}px`;
        box.style.top = `${top}px`;
        box.style.width = `${width}px`;
        box.style.height = `${height}px`;
    }

    handleResizeEnd = () => {
        this.resizeInfo = null;
        this.isUserResizing = false;
        this.setState({ isResizing: false });
        document.body.style.cursor = "";
        window.removeEventListener("mousemove", this.handleResizeMove);
        window.removeEventListener("mouseup", this.handleResizeEnd);
    }

    renderResizeHandles() {
        const edge = 6;
        const corner = 12;
        const handles = {
            n:  { top: 0, left: corner, right: corner, height: edge },
            s:  { bottom: 0, left: corner, right: corner, height: edge },
            e:  { right: 0, top: corner, bottom: corner, width: edge },
            w:  { left: 0, top: corner, bottom: corner, width: edge },
            ne: { top: 0, right: 0, width: corner, height: corner },
            nw: { top: 0, left: 0, width: corner, height: corner },
            se: { bottom: 0, right: 0, width: corner, height: corner },
            sw: { bottom: 0, left: 0, width: corner, height: corner }
        };
        return Object.keys(handles).map((dir) => (
            <div
                key={dir}
                onMouseDown={this.handleResizeStart(dir)}
                style={{
                    position: 'absolute',
                    zIndex: 1,
                    cursor: RESIZE_CURSORS[dir],
                    ...handles[dir]
                }}
            />
        ));
    }

    handleMouseUp = () => {
        this.setState({ isDragging: false });
        this.setState({ isResizing: false });
        window.removeEventListener("mousemove", this.handleMouseMove);
        window.removeEventListener("mouseup", this.handleMouseUp);
    }

    handleMouseMove = (e) => {
        if (this.state.isResizing) return;
        if (e.clientX < 0 || e.clientY < 40) return;
        if (e.clientX > window.innerWidth || e.clientY > window.innerHeight) return;

        this.setState({
            dragInfo: {
                ...this.state.dragInfo,
                x: e.clientX - this.state.dragInfo.offsetX,
                y: e.clientY - this.state.dragInfo.offsetY
            }
        });
        if (this.boxRef.current) {
            this.boxRef.current.style.position = 'absolute';
            this.boxRef.current.style.left = `${this.state.dragInfo.x}px`;
            this.boxRef.current.style.top = `${this.state.dragInfo.y}px`;
            this.boxRef.current.style.cursor = 'move';
        }
    }


    render() {
        const maximized = this.state.isMaximized;
        const {
            children,
            headerText,
            initialStyle,
            showMinimizeButton,
            minimizedStyle } = this.props;
     
        const baseStyle = {
            backgroundColor: 'var(--bs-body-bg)',
            border: '1px solid #000',
            cursor: 'move',
            display: 'flex',
            flexDirection: "column",
            fontSize: '12px',
            margin: '10px',
            padding: '5px',
            overflow: 'hidden', 
            position: 'absolute',
            userSelect: 'none',
            zIndex: 10200
        };
        const activeStyle = maximized ? initialStyle : minimizedStyle;    
        return (
            <div onMouseDown={this.handleMouseDown}
               style={{
                ...baseStyle,
                ...activeStyle
                }}
                ref={this.boxRef}
            >   
                {this.renderResizeHandles()}
                <div className="border-bottom border-2" style={{ 
                    minHeight: '30px', 
                    maxHeight: '30px', 
                    overflowY: 'hidden', 
                    overflowX: 'hidden', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'space-between', 
                    marginBottom: '8px' }}>
                    <div>
                        <h6 className="m-2">{headerText}</h6>   
                    </div>
                    
                    <div style={{cursor: 'pointer'}} className="m-2">
                        <i className="bi bi-dash me-2 window-icon" title="minimer"  hidden={!showMinimizeButton} onClick={() => this.setState({ isMaximized: false })} ></i>
                        <i className="bi bi-square window-icon" title="maksimer" hidden={!showMinimizeButton} onClick={() => this.setState({ isMaximized: true })}  ></i>
                    </div>
                </div>
                {/* Children stay mounted when minimized so their event listeners (e.g. map click selection) keep working */}
                <div className="draggable-children" style={{
                    display: maximized ? 'flex' : 'none',
                    flexDirection: 'column',
                    flex: '1 1 auto',
                    minHeight: 0,
                    overflow: 'auto'
                }}>
                 {children}
                </div>
            </div>
        );
    }
}

export default DraggableBox;
