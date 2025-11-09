import React, { useState, useEffect, useCallback } from "react";

const NewRenoCongestionControl = ({
  nodes,
  setNodes,
  selectedNodeId,
  onUpdateNetwork,
}) => {
  const DUP_ACK_THRESHOLD = 3;
  const currentNode = nodes[selectedNodeId];

  const [duplicateAcks, setDuplicateAcks] = useState(0);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [recoverPoint, setRecoverPoint] = useState(null); // highest sent packet when loss happened

  const enterFastRecovery = useCallback(() => {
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

    setRecoverPoint(currentNode.sent[currentNode.sent.length - 1]);
    setDuplicateAcks(0);
    setRecoveryMode(true);
    onUpdateNetwork();
  }, [currentNode, selectedNodeId, setNodes, onUpdateNetwork]);

  const handleFastRecovery = useCallback(() => {
    if (!currentNode || recoverPoint === null) return;

    const ack = currentNode.ack;

    if (ack < recoverPoint) {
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
      return;
    }

    const updatedNode = { ...currentNode, cwnd: currentNode.ssthresh };
    setNodes((prev) => {
      const newNodes = [...prev];
      newNodes[selectedNodeId] = updatedNode;
      return newNodes;
    });

    setRecoveryMode(false);
    setRecoverPoint(null);
    onUpdateNetwork();
  }, [currentNode, recoverPoint, selectedNodeId, setNodes, onUpdateNetwork]);

  const growNormally = useCallback(() => {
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
    }
  }, [currentNode]);

  useEffect(() => {
    if (!currentNode) return;

    if (duplicateAcks >= DUP_ACK_THRESHOLD && !recoveryMode) {
      enterFastRecovery();
      return;
    }

    if (recoveryMode) {
      handleFastRecovery();
      return;
    }

    growNormally();
  }, [
    duplicateAcks,
    recoveryMode,
    enterFastRecovery,
    handleFastRecovery,
    growNormally,
    currentNode,
  ]);

  return (
    <div>
      <h4>TCP NewReno</h4>
      <p>cwnd: {currentNode ? currentNode.cwnd : "-"}</p>
      <p>ssthresh: {currentNode ? currentNode.ssthresh : "-"}</p>
      <p>Duplicate ACKs: {duplicateAcks}</p>
      <p>Recovery Mode: {recoveryMode ? "Active" : "Inactive"}</p>
      <p>Recover Point: {recoverPoint ? recoverPoint : "-"}</p>
    </div>
  );
};

export default NewRenoCongestionControl;
