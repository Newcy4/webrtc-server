/*
 * @Date: 2026-01-14 20:34:19
 * @LastEditors: Newcy4 newcy44@gmail.com
 * @LastEditTime: 2026-01-14 23:54:43
 * @FilePath: /VideoCall/webrtc-server/index.js
 */
const socket = require("socket.io");
const http = require("http");

const server = http.createServer();
const io = socket(server, {
  cors: {
    origin: "*", // 配置跨域
  },
});

io.on("connection", (sock) => {
  console.log("连接成功.");
  // 向客户端发送连接成功的消息
  sock.emit("connectionSuccess");

  sock.on("joinRoom", (roomId) => {
    sock.join(roomId);
    sock.roomId = roomId; // 记录当前发送者所在房间
    console.log(`用户加入房间: ${roomId}`);
  });

  sock.on("callRemote", (roomId) => {
    if (!sock.roomId) return;
    console.log(`用户发起视频请求: ${roomId}`);
    // 检查房间内是否有其他用户
    const room = io.sockets.adapter.rooms.get(roomId);
    if (!room || room.size < 2) {
      sock.emit("callFailed", "对方不在线");
      return;
    }
    // 通知房间内的其他用户有视频请求
    sock.to(roomId).emit("incomingCall");
  });

  sock.on("acceptCall", (roomId) => {
    if (!sock.roomId) return;
    console.log(`用户同意视频请求: ${roomId}`);
    // 通知房间内的其他用户视频请求被接受
    sock.to(roomId).emit("callAccepted");
  });

  // 接收发起者 offer，并通知房间内的其他用户
  sock.on("sendOffer", ({ roomId, offer }) => {
    if (!sock.roomId) return;
    // 通知房间内的其他用户视频请求被接受
    sock.to(roomId).emit("acceptOffer", offer);
  });

  // 接收接收方 answer，并通知房间内的其他用户
  sock.on("sendAnswer", ({ roomId, answer }) => {
    if (!sock.roomId) return;
    // 通知房间内的其他用户视频请求被接受
    console.log("服务器收到 answer:", roomId);
    sock.to(roomId).emit("acceptAnswer", answer);
  });

  // 接收 ICE Candidate，并通知房间内的其他用户
  sock.on("sendIceCandidate", ({ roomId, candidate }) => {
    if (!sock.roomId) return;
    // 通知房间内的其他用户视频请求被接受
    sock.to(roomId).emit("acceptIceCandidate", candidate);
  });

  sock.on("hangUp", (roomId) => {
    if (!sock.roomId) return;
    console.log(`用户挂断电话: ${roomId}`);
    // 通知房间内的其他用户挂断电话
    io.to(roomId).emit("hangUpCall");
  });

  // 处理异常断线，如果手机锁屏、浏览器被杀、网络瞬断，hangUp 事件无法触发
  sock.on("disconnect", () => {
    if (sock.roomId) {
      io.to(sock.roomId).emit("hangUpCall");
    }
  });
});

server.listen(3000, () => {
  console.log("服务器启动成功");
});
