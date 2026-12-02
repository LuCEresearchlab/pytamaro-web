{
  description = "PyTamaro Web env";

  inputs = {
     nixpkgs.url = "https://channels.nixos.org/nixos-unstable/nixexprs.tar.zst";
  };

  nixConfig = {
    bash-prompt = "(*) \\033[0;34m\\w\\033[0m \\033[1m$\\033[0m ";
  };

  outputs = { self , nixpkgs ,... }: let
    shellDerivation = system: let
      pkgs = import nixpkgs { inherit system; };
    in pkgs.mkShell {
      packages = with pkgs; [
        nodejs_26
        python314
        rustup
        wasm-pack
      ];
    };
  in {
    devShells.x86_64-linux.default = shellDerivation "x86_64-linux";
    devShells.aarch64-darwin.default = shellDerivation "aarch64-darwin";
  };
}
