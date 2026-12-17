# Facts the game states, and where each was checked

Gatekeeper teaches pod security: reading a pod spec and deciding whether it may run. Every line below was checked on 2026-12-16 against the official documentation, read in a browser. On that date the latest versions were Kubernetes 1.38 (the docs on kubernetes.io), OpenShift Container Platform 5.0 and Red Hat Advanced Cluster Security 5.0. docs.redhat.com refuses automated fetches, so its pages were read in Chrome.

## The rules the worlds teach

| In the game | Source |
| --- | --- |
| Kubernetes defines three Pod Security Standards: Privileged, Baseline and Restricted | [Pod Security Standards](https://kubernetes.io/docs/concepts/security/pod-security-standards/) |
| Baseline: `privileged` must be false or unset; the node's namespaces (`hostNetwork`, `hostPID`, `hostIPC`) must be false or unset; hostPath volumes are forbidden; host ports "should be disallowed entirely (recommended) or restricted to a known list"; added capabilities only from a short list that includes `NET_BIND_SERVICE` and not `SYS_ADMIN`, `NET_ADMIN` or `SYS_PTRACE` | Same page |
| Restricted: `allowPrivilegeEscalation` must be false; `runAsNonRoot` must be true; `runAsUser` must not be 0; seccomp must be `RuntimeDefault` or `Localhost` ("Both the Unconfined profile and the absence of a profile are prohibited"); "Containers must drop ALL capabilities, and are only permitted to add back the NET_BIND_SERVICE capability"; volumes only of the listed types, which include `emptyDir` and `secret` and not `hostPath` | Same page |
| With `runAsNonRoot: true`, the kubelet checks the user at runtime and will "fail to start the container" if it would run as user 0. So a spec that says `runAsNonRoot: true` and `runAsUser: 0` never starts (the World 1 trap) | [Pod v1 API reference, PodSecurityContext and SecurityContext](https://kubernetes.io/docs/reference/kubernetes-api/workload-resources/pod-v1/) |
| OpenShift runs new pods under the `restricted-v2` security context constraint (or `restricted-v3`, the default on a new installation): no privileged containers or host directory volumes, a user from a range set aside for the namespace, ALL capabilities dropped with `NET_BIND_SERVICE` allowed back, seccomp `runtime/default`, and no privilege escalation | [About security context constraints (OpenShift 5.0)](https://docs.redhat.com/en/documentation/openshift_container_platform/5.0/secure-security_context_constraints_about) |
| Pods that really need the node use separate constraints (`hostnetwork`, `hostaccess`, `hostmount-anyuid`, `privileged`); the docs warn to grant them with caution, and `privileged` "should be used only for cluster administration" | Same page |
| Red Hat Advanced Cluster Security's default policy Privileged Container "Alerts when a deployment includes containers that run in privileged mode" | [Default security policies (ACS 5.0)](https://docs.redhat.com/en/documentation/red_hat_advanced_cluster_security_for_kubernetes/5.0/reference-default_security_policies) |
| "You should avoid using the :latest tag when deploying containers in production as it is harder to track which version of the image is running and more difficult to roll back properly." Digests "are immutable"; `imagePullPolicy: Always` pulls whatever the tag points at when the container starts | [Images](https://kubernetes.io/docs/concepts/containers/images/) |
| A Secret means "you don't need to include confidential data in your application code", with less risk of exposure "during the workflow of creating, viewing, and editing Pods". Secrets "are, by default, stored unencrypted in the API server's underlying data store (etcd)", so turn on encryption at rest and limit who can read them | [Secrets](https://kubernetes.io/docs/concepts/configuration/secret/) |
| Cluster admins can list the only registries images may be pulled from (`allowedRegistries`) | [Image controller configuration parameters (OpenShift 5.0)](https://docs.redhat.com/en/documentation/openshift_container_platform/5.0/administer-images_configuration_parameters) |

## Night Shift (unchanged from the earlier version of the game)

| In the game | Source |
| --- | --- |
| Red Hat Advanced Cluster Security ships default runtime policies "Netcat Execution Detected", "Cryptocurrency Mining Process Execution", "Shell Spawned by Java Application" and "Red Hat Package Manager Execution" (all enabled by default) | [Default security policies (ACS 5.0)](https://docs.redhat.com/en/documentation/red_hat_advanced_cluster_security_for_kubernetes/5.0/reference-default_security_policies) |
| With runtime enforcement, a policy violation shuts down the offending pod, "which results in creation of another healthy pod in its place" | [About policy enforcement (ACS 5.0)](https://docs.redhat.com/en/documentation/red_hat_advanced_cluster_security_for_kubernetes/5.0/administer-policy_enforcement_about) |
| The default policy "Kubernetes Actions: Exec into Pod" alerts when the Kubernetes API receives a request to run a command in a container; for policies with runtime enforcement, the admission controller also blocks user-initiated commands such as pod exec | Both pages above |

## General points the game uses

These are true of Linux, containers and Kubernetes in general and name no product:

- User ID 0 is root. A process running as root inside a container that is broken into gives the attacker far more to work with.
- A set-user-ID program is how a process climbs to more privileges than it started with; `allowPrivilegeEscalation: false` stops that.
- `NET_BIND_SERVICE` lets a program listen on a port below 1024; `SYS_ADMIN`, `NET_ADMIN` and `SYS_PTRACE` are broad powers an ordinary app doesn't need (Linux capabilities(7)).
- A read-only hostPath still exposes the node's files; an `emptyDir` is the pod's own scratch space.
- base64 is an encoding, not encryption. Renaming a variable doesn't hide a password.
- A change made inside a running container is lost when the pod is replaced; changes belong in a new image.

## How the game simplifies

- **Fix or Block.** A setting an app doesn't need (root, escalation, privileged, the node's network or files, extra capabilities, Unconfined seccomp, `:latest`, a typed password) is a one-line fix, so the call is Fix. A node tool whose job only works with the host (a node debugger that needs privileged mode, a backup job that reads the node's disk, a packet sniffer on the node's network, a process watcher that needs hostPID) can't be fixed without breaking it, so the call is Block: in a real cluster it would run under its own constraint, granted to the platform team, never in an app's namespace. A registry one letter off your trusted list is Block, because no line fix tells you what that registry served.
- **The fix step** offers three values. The safe one is what the Restricted standard or `restricted-v2` asks for. The wrong ones are common half-fixes (a quoted "0", a read-only hostPath, `drop: [NET_RAW]`, a `:stable` tag, a base64 password), each with the reason it falls short.
- **The image line** shows a version tag or a digest. A tag like `2.0.1` is the game's "exact version"; the fix step adds that a digest is better still, since it can't change.
- **The Secret line** is shown as `APP_SECRET: from Secret app-creds`, short for a `secretKeyRef` in the pod spec.
- On the night shift, every process rule is Kill pod and the exec request is Block, matching the two things runtime enforcement does (shut down the pod, or stop the API call). The process names (`nc -l 4444`, `xmrig`, `java → /bin/sh`, `dnf install`) are examples of what those policies catch.

The apps (`web-shop`, `orders-api` and others), the node tools, the registries (`registry.example.gov`, `quay.example.gov` and their lookalikes), the passwords and the city are made up. Registries use the reserved `example` domain.

## Case files and the case review

The case files and case updates are fiction: made-up teams at `example.gov`, no real people. The breach consequences describe what could happen in the game's story, not real incidents. Every technical statement in the fix steps, the why cards and the review questions restates a fact in the tables or the general points above. The review's wrong answers are common misconceptions, wrong on purpose, and each explanation says why.

When the docs move to a new version, recheck these lines and update the links in `gatekeeper.html` (`const FACT`, `ACS_DOCS`) and in this file.
