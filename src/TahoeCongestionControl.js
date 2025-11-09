import React, { useState, useEffect, useCallback } from "react";

const TahoeCongestionControl = ({
  nodes,
  setNodes,
  selectedNodeId,
  onUpdateNetwork,
}) => {
  const DUPLICATE_ACK_THRESHOLD = 3;

  const currentNode = nodes[selectedNodeId];
  const [duplicateAcks, setDuplicateAcks] = useState(0);

  const handleLossEvent = useCallback(() => {
    if (!currentNode) return;

    const newSsthresh = Math.max(Math.floor(currentNode.cwnd / 2), 1);

    const updatedNode = {
      ...currentNode,
      ssthresh: newSsthresh,
      cwnd: 1,
    };

    setNodes((prevNodes) => {
      const newNodes = [...prevNodes];
      newNodes[selectedNodeId] = updatedNode;
      return newNodes;
    });

    setDuplicateAcks(0);
    onUpdateNetwork();
  }, [currentNode, selectedNodeId, setNodes, onUpdateNetwork]);

  const handleCwndGrowth = useCallback(() => {
    if (!currentNode) return;

    let newCwnd = currentNode.cwnd;

    if (newCwnd < currentNode.ssthresh) {
      newCwnd = newCwnd * 2;
    } else {
      newCwnd = newCwnd + 1;
    }

    const updatedNode = { ...currentNode, cwnd: newCwnd };

    setNodes((prevNodes) => {
      const newNodes = [...prevNodes];
      newNodes[selectedNodeId] = updatedNode;
      return newNodes;
    });

    onUpdateNetwork();
  }, [currentNode, selectedNodeId, setNodes, onUpdateNetwork]);

  useEffect(() => {
    if (!currentNode) return;

    const lastSent = currentNode.sent[currentNode.sent.length - 1];

    if (currentNode.ack === lastSent) {
      setDuplicateAcks((prev) =>
        Math.min(prev + 1, DUPLICATE_ACK_THRESHOLD + 1)
      );
    } else {
      setDuplicateAcks(0);
    }
  }, [currentNode]);

  useEffect(() => {
    if (!currentNode) return;

    if (duplicateAcks >= DUPLICATE_ACK_THRESHOLD) {
      handleLossEvent();
    } else {
      handleCwndGrowth();
    }
  }, [duplicateAcks, handleLossEvent, handleCwndGrowth, currentNode]);

  return (
    <div>
      <h4>TCP Tahoe</h4>
      <p>cwnd: {currentNode ? currentNode.cwnd : "-"}</p>
      <p>ssthresh: {currentNode ? currentNode.ssthresh : "-"}</p>
      <p>Duplicate ACKs: {duplicateAcks}</p>
    </div>
  );
};

export default TahoeCongestionControl;
