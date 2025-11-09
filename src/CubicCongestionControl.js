import React, { useState, useEffect, useCallback } from "react";

const CubicCongestionControl = ({
  nodes,
  setNodes,
  selectedNodeId,
  onUpdateNetwork,
}) => {
  const DUP_ACK_THRESHOLD = 3;
  const currentNode = nodes[selectedNodeId];

  const [duplicateAcks, setDuplicateAcks] = useState(0);
  const [Wmax, setWmax] = useState(1);
  const [timeSinceLoss, setTimeSinceLoss] = useState(0);

  const handleLossEvent = useCallback(() => {
    if (!currentNode) return;

    const newWmax = currentNode.cwnd;
    const newSsthresh = Math.max(Math.floor(newWmax * 0.7), 1);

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

    setWmax(newWmax);
    setTimeSinceLoss(0);
    setDuplicateAcks(0);
    onUpdateNetwork();
  }, [currentNode, selectedNodeId, setNodes, onUpdateNetwork]);

  const growCubic = useCallback(() => {
    if (!currentNode) return;

    const t = timeSinceLoss + 1;

    let newCwnd;

    if (currentNode.cwnd < Wmax) {
      newCwnd =
        currentNode.cwnd +
        Math.max(1, Math.floor((Wmax - currentNode.cwnd) / 4));
    } else {
      newCwnd = currentNode.cwnd + Math.floor((t * t) / 5) + 1;
    }

    const updatedNode = { ...currentNode, cwnd: newCwnd };

    setNodes((prev) => {
      const newNodes = [...prev];
      newNodes[selectedNodeId] = updatedNode;
      return newNodes;
    });

    setTimeSinceLoss(t);
    onUpdateNetwork();
  }, [
    currentNode,
    Wmax,
    timeSinceLoss,
    selectedNodeId,
    setNodes,
    onUpdateNetwork,
  ]);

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

    if (duplicateAcks >= DUP_ACK_THRESHOLD) {
      handleLossEvent();
      return;
    }

    growCubic();
  }, [duplicateAcks, handleLossEvent, growCubic, currentNode]);

  return (
    <div>
      <h4>TCP Cubic (Simplified)</h4>
      <p>cwnd: {currentNode ? currentNode.cwnd : "-"}</p>
      <p>ssthresh: {currentNode ? currentNode.ssthresh : "-"}</p>
      <p>Duplicate ACKs: {duplicateAcks}</p>
      <p>Wmax: {Wmax}</p>
      <p>Time Since Loss: {timeSinceLoss}</p>
    </div>
  );
};

export default CubicCongestionControl;
