<!-- plugged.host: Edge image operations -->
# Edge volume mirror

The image uses a digest-pinned Wings build with rsync and OpenSSH. The entrypoint
keeps certificates and the node's private identity under the persistent Wings
directory, outside server volumes. Before replacing older images, copy the existing
certificate directory to the persistent Wings directory and verify its links.

Register only the public key with a restricted per-node receiver. Provision a
root-only SSH config named `mirror.ssh` in the same directory as `identity`.
Use the mirror host alias required by Wings, strict host verification and a
pinned host key. The initial placeholder refuses all connections until enrollment atomically replaces it. Never bake a shared
storage credential into the image. Verify the mount, container states and
receiver progress after each rollout. A mirror propagates deletions within
eligible volumes and has no historical restore points.

Before updating legacy machines, migrate local daemon state, including existing
player archives, into the volume's Wings state directory and verify the copy.
The entrypoint links the default daemon root to this directory. The mirror
still sends only registered game volumes to the remote receiver.
