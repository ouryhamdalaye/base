import { ESLintUtils, TSESTree } from "@typescript-eslint/utils";

export const createRule = ESLintUtils.RuleCreator(
  (name) => `https://example.invalid/eslint-plugin-base/rules/${name}`
);

export const requireIdInUpdateRule = createRule({
  name: "require-id-in-update",
  meta: {
    type: "problem",
    docs: {
      description:
        "Require id in the second argument of repository update method",
      recommended: "error",
    },
    messages: {
      missingId:
        'The second argument of a repository update method must contain the \"id\" property.',
    },
    schema: [], // no options
  },
  defaultOptions: [],
  create(context) {
    const parserServices = ESLintUtils.getParserServices(context);
    const checker = parserServices.program.getTypeChecker();

    return {
      /**
       * @param {TSESTree.CallExpression} node
       */
      CallExpression(node) {
        const callee = node.callee;

        if (
          callee.type !== "MemberExpression" ||
          callee.property.type !== "Identifier" ||
          callee.property.name !== "update"
        ) {
          return;
        }

        const memberExpr = callee.object;
        const tsNode = parserServices.esTreeNodeToTSNodeMap.get(memberExpr);
        const type = checker.getTypeAtLocation(tsNode);
        const typeName = checker.typeToString(type);

        // A bit weak, but it's hard to check for Repository from TypeORM without adding a dependency
        const isRepository = typeName.includes("Repository<");

        let objectName;
        if (
          memberExpr.type === "MemberExpression" &&
          memberExpr.property.type === "Identifier"
        ) {
          objectName = memberExpr.property.name;
        } else if (memberExpr.type === "Identifier") {
          objectName = memberExpr.name;
        }

        if (
          !isRepository &&
          !(objectName && objectName.endsWith("Repository"))
        ) {
          return;
        }

        if (node.arguments.length < 2) {
          return;
        }

        const secondArg = node.arguments[1];

        if (secondArg.type === "ObjectExpression") {
          const hasId = secondArg.properties.some((prop) => {
            if (prop.type !== "Property" || prop.key.type !== "Identifier") {
              return false;
            }
            return prop.key.name === "id";
          });

          if (!hasId) {
            context.report({
              node: secondArg,
              messageId: "missingId",
            });
          }
        } else if (secondArg.type === "Identifier") {
          const tsNodeForVar =
            parserServices.esTreeNodeToTSNodeMap.get(secondArg);
          const varType = checker.getTypeAtLocation(tsNodeForVar);
          const idProperty = varType.getProperty("id");

          if (!idProperty) {
            context.report({
              node: secondArg,
              messageId: "missingId",
            });
          }
        }
      },
    };
  },
});
