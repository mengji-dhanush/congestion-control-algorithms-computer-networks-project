import React, { useState, useEffect, useCallback } from "react";

const RenoCongestionControl = ({
  nodes,
  setNodes,
  selectedNodeId,
  onUpdateNetwork,
}) => {
  const DUP_ACK_THRESHOLD = 3;
  const currentNode = nodes[selectedNodeId];

  const [duplicateAcks, setDuplicateAcks] = useState(0);
  const [recoveryMode, setRecoveryMode] = useState(false);

  const handleFastRetransmit = useCallback(() => {
    if (!currentNode) return;

    const newSsthresh = Math.max(Math.floor(currentNode.cwnd / 2), 1);

    const updatedNode = {
      ...currentNode,
      ssthresh: newSsthresh,
      cwnd: newSsthresh,
    };

    setNodes((prev) => {
      const newNodes = [...prev];
      newNodes[selectedNodeId] = updatedNode;
      return newNodes;
    });

    setDuplicateAcks(0);
    setRecoveryMode(true);
    onUpdateNetwork();
  }, [currentNode, selectedNodeId, setNodes, onUpdateNetwork]);

  const handleFastRecovery = useCallback(() => {
    if (!currentNode) return;

    const updatedNode = {
      ...currentNode,
      cwnd: currentNode.cwnd + 1,
    };

    setNodes((prev) => {
      const newNodes = [...prev];
      newNodes[selectedNodeId] = updatedNode;
      return newNodes;
    });

    onUpdateNetwork();
  }, [currentNode, selectedNodeId, setNodes, onUpdateNetwork]);

  const exitRecovery = useCallback(() => {
    setRecoveryMode(false);
  }, []);

  const increaseCwndNormal = useCallback(() => {
    if (!currentNode) return;

    let newCwnd = currentNode.cwnd;

    if (newCwnd < currentNode.ssthresh) {
      newCwnd = newCwnd * 2;
    } else {
      newCwnd = newCwnd + 1;
    }

    const updatedNode = { ...currentNode, cwnd: newCwnd };

    setNodes((prev) => {
      const newNodes = [...prev];
      newNodes[selectedNodeId] = updatedNode;
      return newNodes;
    });

    onUpdateNetwork();
  }, [currentNode, selectedNodeId, setNodes, onUpdateNetwork]);

  useEffect(() => {
    if (!currentNode) return;

    const lastSent = currentNode.sent[currentNode.sent.length - 1];

    if (currentNode.ack === lastSent) {
      setDuplicateAcks((prev) => Math.min(prev + 1, DUP_ACK_THRESHOLD + 1));
    } else {
      setDuplicateAcks(0);

      if (recoveryMode) {
        exitRecovery();
      }
    }
  }, [currentNode, recoveryMode, exitRecovery]);

  useEffect(() => {
    if (!currentNode) return;

    if (duplicateAcks >= DUP_ACK_THRESHOLD && !recoveryMode) {
      handleFastRetransmit();
      return;
    }

    if (recoveryMode) {
      handleFastRecovery();
      return;
    }

    increaseCwndNormal();
  }, [
    duplicateAcks,
    recoveryMode,
    handleFastRetransmit,
    handleFastRecovery,
    increaseCwndNormal,
    currentNode,
  ]);

  return (
    <div>
      <h4>TCP Reno</h4>
      <p>cwnd: {currentNode ? currentNode.cwnd : "-"}</p>
      <p>ssthresh: {currentNode ? currentNode.ssthresh : "-"}</p>
      <p>Duplicate ACKs: {duplicateAcks}</p>
      <p>Recovery Mode: {recoveryMode ? "Active" : "Inactive"}</p>
    </div>
  );
};

export default RenoCongestionControl;
